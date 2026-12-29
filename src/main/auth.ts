// Ponte de autenticação com a Neon Auth (Managed Better Auth).
// As requisições saem do processo principal usando uma partição persistente do
// Electron, então o cookie de sessão (HttpOnly/Secure) nunca passa pelo renderer.

import { session, type Session } from "electron";
import { AUTH_BASE_URL, AUTH_ORIGIN, AUTH_PARTITION } from "../shared/config";
import type { ApiResult, AuthOutcome, User } from "../shared/types";

interface AuthResponse {
  /** 0 indica falha de rede. */
  status: number;
  ok: boolean;
  data: any;
}

const ERROR_MESSAGES: Record<string, string> = {
  EMAIL_NOT_VERIFIED: "Seu e-mail ainda não foi verificado. Enviamos um código para você.",
  INVALID_EMAIL_OR_PASSWORD: "E-mail ou senha incorretos. Confira e tente novamente.",
  USER_ALREADY_EXISTS: "Já existe uma conta com este e-mail. Faça login para continuar.",
  USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL: "Já existe uma conta com este e-mail. Faça login para continuar.",
  PASSWORD_TOO_SHORT: "A senha é muito curta. Use pelo menos 8 caracteres.",
  PASSWORD_TOO_LONG: "A senha é muito longa. Escolha uma senha menor.",
  INVALID_OTP: "Código inválido ou expirado. Confira os dígitos e tente novamente.",
  OTP_EXPIRED: "O código expirou. Solicite um novo código.",
  TOO_MANY_ATTEMPTS: "Muitas tentativas. Aguarde alguns minutos antes de tentar novamente.",
  TOO_MANY_REQUESTS: "Muitas tentativas em pouco tempo. Aguarde alguns instantes.",
  VALIDATION_ERROR: "Confira os dados informados e tente novamente.",
  INVALID_EMAIL: "Informe um e-mail válido.",
  MISSING_OR_NULL_ORIGIN: "Não foi possível validar a origem da solicitação.",
};

function mapUser(raw: any): User {
  return {
    id: String(raw.id),
    name: String(raw.name ?? ""),
    email: String(raw.email ?? ""),
  };
}

export class AuthService {
  private ses: Session = session.fromPartition(AUTH_PARTITION);
  private cachedToken: { token: string; fetchedAt: number } | null = null;

  private async call(method: "GET" | "POST", path: string, body?: unknown): Promise<AuthResponse> {
    const headers: Record<string, string> = {
      Accept: "application/json",
      Origin: AUTH_ORIGIN,
    };
    if (body !== undefined) headers["Content-Type"] = "application/json";

    try {
      const res = await this.ses.fetch(`${AUTH_BASE_URL}${path}`, {
        method,
        headers,
        body: body !== undefined ? JSON.stringify(body) : undefined,
        credentials: "include",
        cache: "no-store",
      });
      const text = await res.text();
      let data: any = null;
      try {
        data = text ? JSON.parse(text) : null;
      } catch {
        data = null;
      }
      return { status: res.status, ok: res.ok, data };
    } catch (error) {
      console.warn(`[auth] falha de rede em ${method} ${path}:`, (error as Error)?.message);
      return { status: 0, ok: false, data: null };
    }
  }

  /**
   * Grava imediatamente os cookies da sessão em disco. Sem isso, fechar o app
   * logo após entrar pode perder o cookie antes do flush periódico do Chromium.
   */
  private async flushCookies(): Promise<void> {
    try {
      await this.ses.cookies.flushStore();
    } catch (error) {
      console.warn("[auth] não foi possível gravar os cookies:", (error as Error)?.message);
    }
  }

  private describeError(res: AuthResponse): { error: string; code?: string } {
    if (res.status === 0) {
      return {
        error: "Não foi possível conectar ao servidor. Verifique sua internet e tente novamente.",
        code: "NETWORK",
      };
    }
    const code = typeof res.data?.code === "string" ? res.data.code : undefined;
    if (code && ERROR_MESSAGES[code]) return { error: ERROR_MESSAGES[code], code };
    if (res.status === 429) {
      return { error: ERROR_MESSAGES.TOO_MANY_REQUESTS, code: "TOO_MANY_REQUESTS" };
    }
    if (res.status >= 500) {
      return { error: "O serviço de contas está instável. Tente novamente em instantes.", code };
    }
    return { error: "Não foi possível concluir a operação. Tente novamente.", code };
  }

  async getSession(): Promise<User | null> {
    const res = await this.call("GET", "/get-session");
    if (!res.ok) return null;
    const user = res.data?.user;
    return user && user.id ? mapUser(user) : null;
  }

  async signUp(input: { name: string; email: string; password: string }): Promise<ApiResult<AuthOutcome>> {
    const res = await this.call("POST", "/sign-up/email", {
      name: input.name,
      email: input.email,
      password: input.password,
    });

    if (!res.ok) {
      const err = this.describeError(res);
      if (err.code === "EMAIL_NOT_VERIFIED") {
        return { ok: true, data: { status: "verification_required", email: input.email } };
      }
      return { ok: false, ...err };
    }

    // Se por algum motivo a sessão já tiver sido criada, entra direto.
    const user = await this.getSession();
    if (user) {
      await this.flushCookies();
      return { ok: true, data: { status: "authenticated", user } };
    }

    return { ok: true, data: { status: "verification_required", email: input.email } };
  }

  async verifyEmail(input: { email: string; code: string }): Promise<ApiResult<AuthOutcome>> {
    const res = await this.call("POST", "/email-otp/verify-email", {
      email: input.email,
      otp: input.code,
    });

    if (!res.ok) return { ok: false, ...this.describeError(res) };

    this.cachedToken = null;
    const user = await this.getSession();
    if (user) {
      await this.flushCookies();
      return { ok: true, data: { status: "authenticated", user } };
    }

    return { ok: true, data: { status: "verified_no_session" } };
  }

  async resendVerification(input: { email: string }): Promise<ApiResult<{ sent: true }>> {
    const res = await this.call("POST", "/email-otp/send-verification-otp", {
      email: input.email,
      type: "email-verification",
    });
    if (!res.ok) return { ok: false, ...this.describeError(res) };
    return { ok: true, data: { sent: true } };
  }

  async signIn(input: { email: string; password: string }): Promise<ApiResult<AuthOutcome>> {
    const res = await this.call("POST", "/sign-in/email", {
      email: input.email,
      password: input.password,
    });

    this.cachedToken = null;

    if (!res.ok) {
      const err = this.describeError(res);
      if (err.code === "EMAIL_NOT_VERIFIED") {
        return {
          ok: false,
          code: "EMAIL_NOT_VERIFIED",
          error: "Confirme seu e-mail para entrar. Enviamos um código de verificação para você.",
        };
      }
      return { ok: false, ...err };
    }

    const user = res.data?.user ? mapUser(res.data.user) : await this.getSession();
    if (!user) {
      return { ok: false, error: "Não foi possível iniciar sua sessão. Tente novamente." };
    }
    await this.flushCookies();
    return { ok: true, data: { status: "authenticated", user } };
  }

  async signOut(): Promise<ApiResult<{ done: true }>> {
    await this.call("POST", "/sign-out");
    this.cachedToken = null;
    try {
      await this.ses.clearStorageData({ storages: ["cookies"] });
      await this.flushCookies();
    } catch (error) {
      console.warn("[auth] não foi possível limpar cookies:", (error as Error)?.message);
    }
    return { ok: true, data: { done: true } };
  }

  async requestPasswordReset(input: { email: string }): Promise<ApiResult<{ sent: true }>> {
    const res = await this.call("POST", "/email-otp/send-verification-otp", {
      email: input.email,
      type: "forget-password",
    });
    if (!res.ok) return { ok: false, ...this.describeError(res) };
    return { ok: true, data: { sent: true } };
  }

  async resetPassword(input: {
    email: string;
    code: string;
    password: string;
  }): Promise<ApiResult<{ reset: true }>> {
    const res = await this.call("POST", "/email-otp/reset-password", {
      email: input.email,
      otp: input.code,
      password: input.password,
    });
    if (!res.ok) return { ok: false, ...this.describeError(res) };
    return { ok: true, data: { reset: true } };
  }

  /**
   * Devolve um JWT curto (15 min) emitido pela Neon Auth para chamar a API.
   * O token fica em cache por até 5 minutos; em caso de 401 a API pede um novo.
   */
  async getAccessToken(forceRefresh = false): Promise<string | null> {
    const now = Date.now();
    if (!forceRefresh && this.cachedToken && now - this.cachedToken.fetchedAt < 5 * 60_000) {
      return this.cachedToken.token;
    }

    const res = await this.call("GET", "/token");
    if (!res.ok || typeof res.data?.token !== "string") {
      this.cachedToken = null;
      return null;
    }
    this.cachedToken = { token: res.data.token, fetchedAt: now };
    return this.cachedToken.token;
  }
}
