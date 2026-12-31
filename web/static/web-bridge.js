// Ponte do Finanças+ para o modo estático (Render Static Site).
// Expõe window.financas com a mesma API do preload do Electron, mas conversando
// diretamente com a Neon Auth e a Neon Function (CORS + origem confiável).
// O cookie de sessão da Neon Auth fica no navegador (HttpOnly/Secure) e o JWT
// é obtido em /token e mantido apenas em memória.

(function () {
  "use strict";

  if (window.financas) return;

  const AUTH_BASE_URL =
    "https://ep-autumn-meadow-bnimxtpt.neonauth.c-10.us-east-2.aws.neon.tech/neondb/auth";
  const API_BASE_URL = "https://br-floral-silence-bn10haz9-api.compute.c-10.us-east-2.aws.neon.tech";
  const TOKEN_TTL_MS = 5 * 60_000;

  const ERROR_MESSAGES = {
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

  let cachedToken = null;

  function mapUser(raw) {
    return {
      id: String(raw.id),
      name: String(raw.name ?? ""),
      email: String(raw.email ?? ""),
    };
  }

  async function authCall(method, path, body) {
    const headers = { Accept: "application/json" };
    if (body !== undefined) headers["Content-Type"] = "application/json";

    try {
      const res = await fetch(AUTH_BASE_URL + path, {
        method,
        headers,
        body: body !== undefined ? JSON.stringify(body) : undefined,
        credentials: "include",
        cache: "no-store",
      });
      const text = await res.text();
      let data = null;
      try {
        data = text ? JSON.parse(text) : null;
      } catch (_) {
        data = null;
      }
      return { status: res.status, ok: res.ok, data };
    } catch (error) {
      console.warn(`[auth] falha de rede em ${method} ${path}:`, error && error.message);
      return { status: 0, ok: false, data: null };
    }
  }

  function describeError(res) {
    if (res.status === 0) {
      return {
        error: "Não foi possível conectar ao servidor. Verifique sua internet e tente novamente.",
        code: "NETWORK",
      };
    }
    const code = res.data && typeof res.data.code === "string" ? res.data.code : undefined;
    if (code && ERROR_MESSAGES[code]) return { error: ERROR_MESSAGES[code], code };
    if (res.status === 429) {
      return { error: ERROR_MESSAGES.TOO_MANY_REQUESTS, code: "TOO_MANY_REQUESTS" };
    }
    if (res.status >= 500) {
      return { error: "O serviço de contas está instável. Tente novamente em instantes.", code };
    }
    return { error: "Não foi possível concluir a operação. Tente novamente.", code };
  }

  async function getSession() {
    const res = await authCall("GET", "/get-session");
    if (!res.ok) return null;
    const user = res.data && res.data.user;
    return user && user.id ? mapUser(user) : null;
  }

  /**
   * Devolve um JWT curto (15 min) emitido pela Neon Auth para chamar a API.
   * O token fica em cache por até 5 minutos; em caso de 401 a API pede um novo.
   */
  async function getAccessToken(forceRefresh) {
    const now = Date.now();
    if (!forceRefresh && cachedToken && now - cachedToken.fetchedAt < TOKEN_TTL_MS) {
      return cachedToken.token;
    }

    const res = await authCall("GET", "/token");
    if (!res.ok || !res.data || typeof res.data.token !== "string") {
      cachedToken = null;
      return null;
    }
    cachedToken = { token: res.data.token, fetchedAt: now };
    return cachedToken.token;
  }

  const auth = {
    async getSession() {
      const user = await getSession();
      return { ok: true, data: { user } };
    },

    async signUp(input) {
      const email = String(input.email).trim();
      const res = await authCall("POST", "/sign-up/email", {
        name: input.name,
        email,
        password: input.password,
      });

      if (!res.ok) {
        const err = describeError(res);
        if (err.code === "EMAIL_NOT_VERIFIED") {
          return { ok: true, data: { status: "verification_required", email } };
        }
        return { ok: false, ...err };
      }

      // Se por algum motivo a sessão já tiver sido criada, entra direto.
      const user = await getSession();
      if (user) return { ok: true, data: { status: "authenticated", user } };
      return { ok: true, data: { status: "verification_required", email } };
    },

    async verifyEmail(input) {
      const email = String(input.email).trim();
      const code = String(input.code).trim();
      const res = await authCall("POST", "/email-otp/verify-email", { email, otp: code });

      if (!res.ok) return { ok: false, ...describeError(res) };

      cachedToken = null;
      const user = await getSession();
      if (user) return { ok: true, data: { status: "authenticated", user } };
      return { ok: true, data: { status: "verified_no_session" } };
    },

    async resendVerification(input) {
      const email = String(input.email).trim();
      const res = await authCall("POST", "/email-otp/send-verification-otp", {
        email,
        type: "email-verification",
      });
      if (!res.ok) return { ok: false, ...describeError(res) };
      return { ok: true, data: { sent: true } };
    },

    async signIn(input) {
      const email = String(input.email).trim();
      const res = await authCall("POST", "/sign-in/email", {
        email,
        password: input.password,
      });

      cachedToken = null;

      if (!res.ok) {
        const err = describeError(res);
        if (err.code === "EMAIL_NOT_VERIFIED") {
          return {
            ok: false,
            code: "EMAIL_NOT_VERIFIED",
            error: "Confirme seu e-mail para entrar. Enviamos um código de verificação para você.",
          };
        }
        return { ok: false, ...err };
      }

      const user = res.data && res.data.user ? mapUser(res.data.user) : await getSession();
      if (!user) {
        return { ok: false, error: "Não foi possível iniciar sua sessão. Tente novamente." };
      }
      return { ok: true, data: { status: "authenticated", user } };
    },

    async signOut() {
      await authCall("POST", "/sign-out");
      cachedToken = null;
      return { ok: true, data: { done: true } };
    },

    async requestPasswordReset(input) {
      const email = String(input.email).trim();
      const res = await authCall("POST", "/email-otp/send-verification-otp", {
        email,
        type: "forget-password",
      });
      if (!res.ok) return { ok: false, ...describeError(res) };
      return { ok: true, data: { sent: true } };
    },

    async resetPassword(input) {
      const email = String(input.email).trim();
      const code = String(input.code).trim();
      const res = await authCall("POST", "/email-otp/reset-password", {
        email,
        otp: code,
        password: input.password,
      });
      if (!res.ok) return { ok: false, ...describeError(res) };
      return { ok: true, data: { reset: true } };
    },
  };

  async function apiRequest(method, path, body) {
    for (let attempt = 0; attempt < 2; attempt++) {
      const token = await getAccessToken(attempt > 0);
      if (!token) {
        return {
          ok: false,
          code: "UNAUTHENTICATED",
          error: "Sua sessão expirou. Entre novamente para continuar.",
        };
      }

      let res;
      try {
        const headers = { Authorization: `Bearer ${token}`, Accept: "application/json" };
        if (body !== undefined) headers["Content-Type"] = "application/json";
        res = await fetch(API_BASE_URL + path, {
          method,
          headers,
          body: body !== undefined ? JSON.stringify(body) : undefined,
          credentials: "omit",
          cache: "no-store",
        });
      } catch (error) {
        console.warn(`[api] falha de rede em ${method} ${path}:`, error && error.message);
        return {
          ok: false,
          code: "NETWORK",
          error: "Sem conexão com o servidor. Verifique sua internet e tente novamente.",
        };
      }

      let data = null;
      try {
        const text = await res.text();
        data = text ? JSON.parse(text) : null;
      } catch (_) {
        data = null;
      }

      if (res.status === 401 && attempt === 0) continue;

      if (res.status === 401) {
        return {
          ok: false,
          code: "UNAUTHENTICATED",
          error: "Sua sessão expirou. Entre novamente para continuar.",
        };
      }

      if (!res.ok) {
        const message =
          data && typeof data.error === "string" && data.error.length < 200
            ? data.error
            : "Não foi possível concluir a operação. Tente novamente.";
        return { ok: false, code: String(res.status), error: message };
      }

      return { ok: true, data };
    }

    return {
      ok: false,
      code: "UNAUTHENTICATED",
      error: "Sua sessão expirou. Entre novamente para continuar.",
    };
  }

  function isNonEmptyString(value) {
    return typeof value === "string" && value.length > 0 && value.length <= 200;
  }

  const data = {
    load: () => apiRequest("GET", "/api/data"),

    async updateProfile(input) {
      if (!input || typeof input.monthlyGoal !== "number") {
        return { ok: false, error: "Informe um valor válido." };
      }
      const res = await apiRequest("PATCH", "/api/me", { monthlyGoal: input.monthlyGoal });
      return res.ok ? { ok: true, data: res.data.profile } : res;
    },

    async createGoal(input) {
      const res = await apiRequest("POST", "/api/goals", input);
      return res.ok ? { ok: true, data: res.data.goal } : res;
    },

    async updateGoal(id, input) {
      if (!isNonEmptyString(id)) return { ok: false, error: "Objetivo não encontrado." };
      const res = await apiRequest("PATCH", `/api/goals/${encodeURIComponent(id)}`, input);
      return res.ok ? { ok: true, data: res.data.goal } : res;
    },

    async deleteGoal(id) {
      if (!isNonEmptyString(id)) return { ok: false, error: "Objetivo não encontrado." };
      const res = await apiRequest("DELETE", `/api/goals/${encodeURIComponent(id)}`);
      return res.ok ? { ok: true, data: { deleted: true } } : res;
    },

    async createTransaction(input) {
      const res = await apiRequest("POST", "/api/transactions", input);
      return res.ok ? { ok: true, data: res.data.transaction } : res;
    },

    async deleteTransaction(id) {
      if (!isNonEmptyString(id)) return { ok: false, error: "Movimentação não encontrada." };
      const res = await apiRequest("DELETE", `/api/transactions/${encodeURIComponent(id)}`);
      return res.ok ? { ok: true, data: { deleted: true } } : res;
    },

    async createInvestment(input) {
      const res = await apiRequest("POST", "/api/investments", input);
      return res.ok ? { ok: true, data: res.data.investment } : res;
    },

    async updateInvestment(id, input) {
      if (!isNonEmptyString(id)) return { ok: false, error: "Investimento não encontrado." };
      const res = await apiRequest("PATCH", `/api/investments/${encodeURIComponent(id)}`, input);
      return res.ok ? { ok: true, data: res.data.investment } : res;
    },

    async deleteInvestment(id) {
      if (!isNonEmptyString(id)) return { ok: false, error: "Investimento não encontrado." };
      const res = await apiRequest("DELETE", `/api/investments/${encodeURIComponent(id)}`);
      return res.ok ? { ok: true, data: { deleted: true } } : res;
    },
  };

  window.financas = {
    auth,
    data,
    app: {
      getVersion: async () => "1.0.0",
    },
  };
})();
