// Tipos compartilhados entre o processo principal (Electron), o preload e a interface.

export type GoalIcon =
  | "gamepad"
  | "plane"
  | "car"
  | "house"
  | "graduation"
  | "ring"
  | "laptop"
  | "gift"
  | "bike"
  | "shield"
  | "target"
  | "star";

export type InvestmentCategory =
  | "poupanca"
  | "renda_fixa"
  | "fundos"
  | "acoes"
  | "cripto"
  | "outros";

export interface User {
  id: string;
  name: string;
  email: string;
}

export interface Profile {
  /** Quanto a pessoa pretende guardar por mês (R$). */
  monthlyGoal: number;
}

export interface Goal {
  id: string;
  name: string;
  targetAmount: number;
  icon: GoalIcon;
  /** Data no formato YYYY-MM-DD ou null quando não há prazo. */
  deadline: string | null;
  createdAt: string;
}

export type TransactionType = "saved" | "withdrawal";

export interface Transaction {
  id: string;
  goalId: string | null;
  type: TransactionType;
  amount: number;
  description: string;
  /** Data no formato YYYY-MM-DD. */
  occurredOn: string;
  createdAt: string;
}

export interface Investment {
  id: string;
  name: string;
  category: InvestmentCategory;
  amountInvested: number;
  currentValue: number;
  /** Data no formato YYYY-MM-DD. */
  investedOn: string;
  createdAt: string;
}

export interface AppData {
  profile: Profile;
  goals: Goal[];
  transactions: Transaction[];
  investments: Investment[];
}

export interface GoalInput {
  name: string;
  targetAmount: number;
  icon: GoalIcon;
  deadline: string | null;
}

export interface TransactionInput {
  type: TransactionType;
  amount: number;
  description: string;
  goalId: string | null;
  occurredOn: string;
}

export interface InvestmentInput {
  name: string;
  category: InvestmentCategory;
  amountInvested: number;
  currentValue: number;
  investedOn: string;
}

// ---------------------------------------------------------------------------
// Resultados de chamadas IPC
// ---------------------------------------------------------------------------

export type ApiResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: string; code?: string };

export type AuthOutcome =
  | { status: "authenticated"; user: User }
  | { status: "verification_required"; email: string }
  | { status: "verified_no_session" };

export interface AuthBridge {
  getSession(): Promise<ApiResult<{ user: User | null }>>;
  signUp(input: { name: string; email: string; password: string }): Promise<ApiResult<AuthOutcome>>;
  verifyEmail(input: { email: string; code: string }): Promise<ApiResult<AuthOutcome>>;
  resendVerification(input: { email: string }): Promise<ApiResult<{ sent: true }>>;
  signIn(input: { email: string; password: string }): Promise<ApiResult<AuthOutcome>>;
  signOut(): Promise<ApiResult<{ done: true }>>;
  requestPasswordReset(input: { email: string }): Promise<ApiResult<{ sent: true }>>;
  resetPassword(input: { email: string; code: string; password: string }): Promise<ApiResult<{ reset: true }>>;
}

export interface DataBridge {
  load(): Promise<ApiResult<AppData>>;
  updateProfile(input: { monthlyGoal: number }): Promise<ApiResult<Profile>>;
  createGoal(input: GoalInput): Promise<ApiResult<Goal>>;
  updateGoal(id: string, input: Partial<GoalInput>): Promise<ApiResult<Goal>>;
  deleteGoal(id: string): Promise<ApiResult<{ deleted: true }>>;
  createTransaction(input: TransactionInput): Promise<ApiResult<Transaction>>;
  deleteTransaction(id: string): Promise<ApiResult<{ deleted: true }>>;
  createInvestment(input: InvestmentInput): Promise<ApiResult<Investment>>;
  updateInvestment(id: string, input: Partial<InvestmentInput>): Promise<ApiResult<Investment>>;
  deleteInvestment(id: string): Promise<ApiResult<{ deleted: true }>>;
}

export interface FinancasBridge {
  auth: AuthBridge;
  data: DataBridge;
  app: {
    getVersion(): Promise<string>;
  };
}
