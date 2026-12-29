// Cliente da Neon Function (API do Finanças+). Cada chamada leva o JWT da Neon
// Auth; o servidor descobre o usuário pelo "sub" do token.

import { net } from "electron";
import { API_BASE_URL } from "../shared/config";
import type { ApiResult } from "../shared/types";
import type { AuthService } from "./auth";

export class ApiService {
  constructor(private readonly auth: AuthService) {}

  async request<T>(method: "GET" | "POST" | "PATCH" | "DELETE", path: string, body?: unknown): Promise<ApiResult<T>> {
    for (let attempt = 0; attempt < 2; attempt++) {
      const token = await this.auth.getAccessToken(attempt > 0);
      if (!token) {
        return {
          ok: false,
          code: "UNAUTHENTICATED",
          error: "Sua sessão expirou. Entre novamente para continuar.",
        };
      }

      let res: Response;
      try {
        const headers: Record<string, string> = { Authorization: `Bearer ${token}`, Accept: "application/json" };
        if (body !== undefined) headers["Content-Type"] = "application/json";
        res = await net.fetch(`${API_BASE_URL}${path}`, {
          method,
          headers,
          body: body !== undefined ? JSON.stringify(body) : undefined,
        });
      } catch (error) {
        console.warn(`[api] falha de rede em ${method} ${path}:`, (error as Error)?.message);
        return {
          ok: false,
          code: "NETWORK",
          error: "Sem conexão com o servidor. Verifique sua internet e tente novamente.",
        };
      }

      let data: any = null;
      try {
        const text = await res.text();
        data = text ? JSON.parse(text) : null;
      } catch {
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
          typeof data?.error === "string" && data.error.length < 200
            ? data.error
            : "Não foi possível concluir a operação. Tente novamente.";
        return { ok: false, code: String(res.status), error: message };
      }

      return { ok: true, data: data as T };
    }

    return { ok: false, code: "UNAUTHENTICATED", error: "Sua sessão expirou. Entre novamente para continuar." };
  }
}
