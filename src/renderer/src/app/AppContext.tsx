import { createContext, useContext } from "react";
import type {
  AppData,
  GoalInput,
  InvestmentInput,
  Transaction,
  TransactionInput,
  TransactionType,
  User,
} from "@shared/types";
import type { FinanceSummary } from "@/lib/finance";

export type PageKey = "inicio" | "transacoes" | "objetivos" | "investimentos" | "configuracoes";

export type Theme = "light" | "dark";

export type ToastTone = "success" | "error" | "info";

export interface ToastItem {
  id: number;
  message: string;
  tone: ToastTone;
}

export interface ConfirmRequest {
  title: string;
  message: string;
  confirmLabel: string;
  cancelLabel?: string;
  /** Use false para ações não destrutivas (botão primário em vez de vermelho). */
  danger?: boolean;
  onConfirm: () => Promise<void> | void;
}

export type ModalState =
  | { kind: "goal"; goalId?: string }
  | { kind: "transaction"; goalId?: string | null; type?: TransactionType }
  | { kind: "investment"; investmentId?: string }
  | { kind: "confirm"; request: ConfirmRequest };

export interface AppContextValue {
  user: User;
  data: AppData;
  summary: FinanceSummary;
  page: PageKey;
  navigate: (page: PageKey) => void;
  refresh: () => Promise<void>;
  notify: (message: string, tone?: ToastTone) => void;
  signOut: () => Promise<void>;
  theme: Theme;
  setTheme: (theme: Theme) => void;
  openGoalModal: (goalId?: string) => void;
  openTransactionModal: (options?: { goalId?: string | null; type?: TransactionType }) => void;
  openInvestmentModal: (investmentId?: string) => void;
  confirm: (request: ConfirmRequest) => void;
  closeModal: () => void;
  saveGoal: (input: GoalInput, goalId?: string) => Promise<boolean>;
  saveTransaction: (input: TransactionInput) => Promise<Transaction | null>;
  saveInvestment: (input: InvestmentInput, investmentId?: string) => Promise<boolean>;
  deleteGoal: (goalId: string) => Promise<void>;
  deleteTransaction: (transactionId: string) => Promise<void>;
  deleteInvestment: (investmentId: string) => Promise<void>;
  updateMonthlyGoal: (monthlyGoal: number) => Promise<boolean>;
}

export const AppContext = createContext<AppContextValue | null>(null);

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp precisa estar dentro de <AppContext.Provider>.");
  return ctx;
}
