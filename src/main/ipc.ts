// Handlers IPC: o renderer só conversa com o processo principal por aqui.

import { app, ipcMain } from "electron";
import { CHANNELS } from "../shared/channels";
import type {
  ApiResult,
  AppData,
  Goal,
  GoalInput,
  Investment,
  InvestmentInput,
  Profile,
  Transaction,
  TransactionInput,
} from "../shared/types";
import type { ApiService } from "./api";
import type { AuthService } from "./auth";

function handle(channel: string, listener: (...args: any[]) => unknown) {
  ipcMain.removeHandler(channel);
  ipcMain.handle(channel, async (_event, ...args) => listener(...args));
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.length > 0 && value.length <= 200;
}

export function registerIpc(auth: AuthService, api: ApiService): void {
  // -------------------------------------------------------------------------
  // Autenticação
  // -------------------------------------------------------------------------
  handle(CHANNELS.AUTH_SESSION, async () => {
    const user = await auth.getSession();
    return { ok: true, data: { user } };
  });

  handle(CHANNELS.AUTH_SIGN_UP, (input) => {
    if (
      !input ||
      typeof input.name !== "string" ||
      typeof input.email !== "string" ||
      typeof input.password !== "string"
    ) {
      return { ok: false, error: "Dados inválidos." };
    }
    return auth.signUp({ name: input.name, email: input.email.trim(), password: input.password });
  });

  handle(CHANNELS.AUTH_VERIFY_EMAIL, (input) => {
    if (!input || typeof input.email !== "string" || typeof input.code !== "string") {
      return { ok: false, error: "Dados inválidos." };
    }
    return auth.verifyEmail({ email: input.email.trim(), code: input.code.trim() });
  });

  handle(CHANNELS.AUTH_RESEND_VERIFICATION, (input) => {
    if (!input || typeof input.email !== "string") return { ok: false, error: "Dados inválidos." };
    return auth.resendVerification({ email: input.email.trim() });
  });

  handle(CHANNELS.AUTH_SIGN_IN, (input) => {
    if (!input || typeof input.email !== "string" || typeof input.password !== "string") {
      return { ok: false, error: "Dados inválidos." };
    }
    return auth.signIn({ email: input.email.trim(), password: input.password });
  });

  handle(CHANNELS.AUTH_SIGN_OUT, () => auth.signOut());

  handle(CHANNELS.AUTH_REQUEST_PASSWORD_RESET, (input) => {
    if (!input || typeof input.email !== "string") return { ok: false, error: "Dados inválidos." };
    return auth.requestPasswordReset({ email: input.email.trim() });
  });

  handle(CHANNELS.AUTH_RESET_PASSWORD, (input) => {
    if (
      !input ||
      typeof input.email !== "string" ||
      typeof input.code !== "string" ||
      typeof input.password !== "string"
    ) {
      return { ok: false, error: "Dados inválidos." };
    }
    return auth.resetPassword({
      email: input.email.trim(),
      code: input.code.trim(),
      password: input.password,
    });
  });

  // -------------------------------------------------------------------------
  // Dados (sempre do usuário autenticado)
  // -------------------------------------------------------------------------
  handle(CHANNELS.DATA_LOAD, async (): Promise<ApiResult<AppData>> => {
    return api.request<AppData>("GET", "/api/data");
  });

  handle(CHANNELS.DATA_UPDATE_PROFILE, async (input): Promise<ApiResult<Profile>> => {
    if (!input || typeof input.monthlyGoal !== "number") {
      return { ok: false, error: "Informe um valor válido." };
    }
    const res = await api.request<{ profile: Profile }>("PATCH", "/api/me", {
      monthlyGoal: input.monthlyGoal,
    });
    return res.ok ? { ok: true, data: res.data.profile } : res;
  });

  handle(CHANNELS.DATA_CREATE_GOAL, async (input: GoalInput): Promise<ApiResult<Goal>> => {
    const res = await api.request<{ goal: Goal }>("POST", "/api/goals", input);
    return res.ok ? { ok: true, data: res.data.goal } : res;
  });

  handle(CHANNELS.DATA_UPDATE_GOAL, async (id: string, input: Partial<GoalInput>): Promise<ApiResult<Goal>> => {
    if (!isNonEmptyString(id)) return { ok: false, error: "Objetivo não encontrado." };
    const res = await api.request<{ goal: Goal }>("PATCH", `/api/goals/${encodeURIComponent(id)}`, input);
    return res.ok ? { ok: true, data: res.data.goal } : res;
  });

  handle(CHANNELS.DATA_DELETE_GOAL, async (id: string): Promise<ApiResult<{ deleted: true }>> => {
    if (!isNonEmptyString(id)) return { ok: false, error: "Objetivo não encontrado." };
    const res = await api.request<{ ok: true }>("DELETE", `/api/goals/${encodeURIComponent(id)}`);
    return res.ok ? { ok: true, data: { deleted: true } } : res;
  });

  handle(CHANNELS.DATA_CREATE_TRANSACTION, async (input: TransactionInput): Promise<ApiResult<Transaction>> => {
    const res = await api.request<{ transaction: Transaction }>("POST", "/api/transactions", input);
    return res.ok ? { ok: true, data: res.data.transaction } : res;
  });

  handle(CHANNELS.DATA_DELETE_TRANSACTION, async (id: string): Promise<ApiResult<{ deleted: true }>> => {
    if (!isNonEmptyString(id)) return { ok: false, error: "Movimentação não encontrada." };
    const res = await api.request<{ ok: true }>("DELETE", `/api/transactions/${encodeURIComponent(id)}`);
    return res.ok ? { ok: true, data: { deleted: true } } : res;
  });

  handle(CHANNELS.DATA_CREATE_INVESTMENT, async (input: InvestmentInput): Promise<ApiResult<Investment>> => {
    const res = await api.request<{ investment: Investment }>("POST", "/api/investments", input);
    return res.ok ? { ok: true, data: res.data.investment } : res;
  });

  handle(
    CHANNELS.DATA_UPDATE_INVESTMENT,
    async (id: string, input: Partial<InvestmentInput>): Promise<ApiResult<Investment>> => {
      if (!isNonEmptyString(id)) return { ok: false, error: "Investimento não encontrado." };
      const res = await api.request<{ investment: Investment }>(
        "PATCH",
        `/api/investments/${encodeURIComponent(id)}`,
        input,
      );
      return res.ok ? { ok: true, data: res.data.investment } : res;
    },
  );

  handle(CHANNELS.DATA_DELETE_INVESTMENT, async (id: string): Promise<ApiResult<{ deleted: true }>> => {
    if (!isNonEmptyString(id)) return { ok: false, error: "Investimento não encontrado." };
    const res = await api.request<{ ok: true }>("DELETE", `/api/investments/${encodeURIComponent(id)}`);
    return res.ok ? { ok: true, data: { deleted: true } } : res;
  });

  handle(CHANNELS.APP_VERSION, () => app.getVersion());
}
