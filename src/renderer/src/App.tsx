import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type {
  ApiResult,
  AppData,
  GoalInput,
  InvestmentInput,
  Transaction,
  TransactionInput,
  TransactionType,
  User,
} from "@shared/types";
import logoPiggy from "@/assets/logo-piggy.png";
import { Header } from "@/components/Header";
import { PixelButton } from "@/components/PixelButton";
import { Sidebar } from "@/components/Sidebar";
import { Toasts } from "@/components/Toasts";
import { ConfirmModal } from "@/modals/ConfirmModal";
import { GoalModal } from "@/modals/GoalModal";
import { InvestmentModal } from "@/modals/InvestmentModal";
import { TransactionModal } from "@/modals/TransactionModal";
import { AuthPage } from "@/pages/AuthPage";
import { DashboardPage } from "@/pages/DashboardPage";
import { GoalsPage } from "@/pages/GoalsPage";
import { InvestmentsPage } from "@/pages/InvestmentsPage";
import { SettingsPage } from "@/pages/SettingsPage";
import { TransactionsPage } from "@/pages/TransactionsPage";
import {
  AppContext,
  type AppContextValue,
  type ConfirmRequest,
  type ModalState,
  type PageKey,
  type Theme,
  type ToastItem,
  type ToastTone,
} from "@/app/AppContext";
import { computeGoalProgress, summarize } from "@/lib/finance";
import { formatBRL } from "@/lib/format";

type Phase = "checking" | "auth" | "loading" | "app" | "boot-error";

const THEME_KEY = "financas:theme";

function readStoredTheme(): Theme {
  try {
    return localStorage.getItem(THEME_KEY) === "dark" ? "dark" : "light";
  } catch {
    return "light";
  }
}

function Splash({ message }: { message: string }) {
  return (
    <div className="splash">
      <div className="splash__brand">
        <img src={logoPiggy} alt="" draggable={false} className="splash__logo" />
        <h1 className="splash__name">Finanças+</h1>
        <p className="splash__tagline">Organize. Planeje. Conquiste.</p>
      </div>
      <div className="splash__loading" role="status" aria-live="polite">
        <span className="pix-spinner pix-spinner--light" aria-hidden="true" />
        <span>{message}</span>
      </div>
    </div>
  );
}

function BootError({
  message,
  onRetry,
  onExit,
}: {
  message: string;
  onRetry: () => void;
  onExit: () => void;
}) {
  return (
    <div className="splash splash--error">
      <div className="boot-error pix-frame">
        <div className="boot-error__in pix-frame__in">
          <h1 className="boot-error__title">Não foi possível carregar seus dados</h1>
          <p className="boot-error__text">{message || "Verifique sua conexão com a internet e tente novamente."}</p>
          <div className="boot-error__actions">
            <PixelButton variant="secondary" onClick={onExit}>
              Voltar para o login
            </PixelButton>
            <PixelButton onClick={onRetry}>Tentar novamente</PixelButton>
          </div>
        </div>
      </div>
    </div>
  );
}

export function App() {
  const [phase, setPhase] = useState<Phase>("checking");
  const [user, setUser] = useState<User | null>(null);
  const [data, setData] = useState<AppData | null>(null);
  const [page, setPage] = useState<PageKey>("inicio");
  const [modal, setModal] = useState<ModalState | null>(null);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [authNotice, setAuthNotice] = useState<string | null>(null);
  const [bootError, setBootError] = useState("");
  const [theme, setThemeState] = useState<Theme>(readStoredTheme);

  const toastId = useRef(0);
  const contentRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch {
      /* armazenamento indisponível: ignora */
    }
  }, [theme]);

  useEffect(() => {
    contentRef.current?.scrollTo({ top: 0 });
  }, [page]);

  // -------------------------------------------------------------------------
  // Avisos (toasts)
  // -------------------------------------------------------------------------

  const notify = useCallback((message: string, tone: ToastTone = "success") => {
    const id = ++toastId.current;
    setToasts((prev) => [...prev.slice(-3), { id, message, tone }]);
    window.setTimeout(
      () => setToasts((prev) => prev.filter((toast) => toast.id !== id)),
      tone === "error" ? 6000 : 4200,
    );
  }, []);

  const dismissToast = useCallback((id: number) => {
    setToasts((prev) => prev.filter((toast) => toast.id !== id));
  }, []);

  // -------------------------------------------------------------------------
  // Sessão e carregamento
  // -------------------------------------------------------------------------

  const expireSession = useCallback(async () => {
    try {
      await window.financas.auth.signOut();
    } catch {
      /* ignora falha ao limpar cookies */
    }
    setUser(null);
    setData(null);
    setModal(null);
    setPage("inicio");
    setPhase("auth");
    setAuthNotice("Sua sessão expirou. Entre novamente para continuar.");
  }, []);

  const loadForUser = useCallback(
    async (nextUser: User, showSplash: boolean) => {
      if (showSplash) {
        setUser(nextUser);
        setPhase("loading");
      }
      let res: ApiResult<AppData>;
      try {
        res = await window.financas.data.load();
      } catch {
        setBootError("Não conseguimos falar com o servidor. Verifique sua conexão com a internet.");
        setPhase("boot-error");
        return;
      }
      if (res.ok) {
        setData(res.data);
        setBootError("");
        setPhase("app");
        setPage("inicio");
        return;
      }
      if (res.code === "UNAUTHENTICATED") {
        await expireSession();
        return;
      }
      setBootError(res.error);
      setPhase("boot-error");
    },
    [expireSession],
  );

  useEffect(() => {
    let cancelled = false;
    (async () => {
      let result: ApiResult<{ user: User | null }> | null = null;
      try {
        result = await window.financas.auth.getSession();
      } catch {
        result = null;
      }
      if (cancelled) return;
      if (result && result.ok && result.data.user) {
        void loadForUser(result.data.user, true);
      } else {
        setPhase("auth");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [loadForUser]);

  const handleAuthenticated = useCallback(
    (nextUser: User) => {
      setAuthNotice(null);
      void loadForUser(nextUser, true);
    },
    [loadForUser],
  );

  const clearAuthNotice = useCallback(() => setAuthNotice(null), []);

  const refresh = useCallback(async () => {
    const res = await window.financas.data.load();
    if (res.ok) {
      setData(res.data);
      return;
    }
    if (res.code === "UNAUTHENTICATED") {
      await expireSession();
      return;
    }
    notify(res.error || "Não foi possível atualizar seus dados.", "error");
  }, [expireSession, notify]);

  const signOut = useCallback(async () => {
    try {
      await window.financas.auth.signOut();
    } catch {
      /* ignora */
    }
    setUser(null);
    setData(null);
    setModal(null);
    setPage("inicio");
    setPhase("auth");
    setAuthNotice(null);
  }, []);

  // -------------------------------------------------------------------------
  // Mutações de dados
  // -------------------------------------------------------------------------

  const persist = useCallback(
    async <T,>(action: () => Promise<ApiResult<T>>, successMessage?: string): Promise<T | null> => {
      let res: ApiResult<T>;
      try {
        res = await action();
      } catch {
        notify("Não foi possível concluir a ação. Tente novamente.", "error");
        return null;
      }
      if (!res.ok) {
        if (res.code === "UNAUTHENTICATED") {
          await expireSession();
          return null;
        }
        notify(res.error || "Não foi possível concluir a ação.", "error");
        return null;
      }
      await refresh();
      if (successMessage) notify(successMessage, "success");
      return res.data;
    },
    [expireSession, notify, refresh],
  );

  const saveGoal = useCallback(
    async (input: GoalInput, goalId?: string) => {
      const result = goalId
        ? await persist(() => window.financas.data.updateGoal(goalId, input), "Objetivo atualizado!")
        : await persist(
            () => window.financas.data.createGoal(input),
            "Objetivo criado! Agora é só começar a guardar.",
          );
      return result !== null;
    },
    [persist],
  );

  const saveTransaction = useCallback(
    async (input: TransactionInput): Promise<Transaction | null> => {
      let res: ApiResult<Transaction>;
      try {
        res = await window.financas.data.createTransaction(input);
      } catch {
        notify("Não foi possível registrar a movimentação. Tente novamente.", "error");
        return null;
      }
      if (!res.ok) {
        if (res.code === "UNAUTHENTICATED") {
          await expireSession();
          return null;
        }
        notify(res.error || "Não foi possível registrar a movimentação.", "error");
        return null;
      }

      const goal = input.goalId ? data?.goals.find((item) => item.id === input.goalId) : undefined;
      const before = goal && data ? computeGoalProgress(goal, data.transactions).saved : 0;
      await refresh();

      if (input.type === "saved") {
        if (goal && before < goal.targetAmount && before + input.amount >= goal.targetAmount) {
          notify(`Parabéns! Você conquistou o objetivo “${goal.name}”.`, "success");
        } else if (goal) {
          notify(`Você guardou ${formatBRL(input.amount)} para “${goal.name}”.`, "success");
        } else {
          notify(`Você guardou ${formatBRL(input.amount)}.`, "success");
        }
      } else {
        notify(`Resgate de ${formatBRL(input.amount)} registrado.`, "info");
      }
      return res.data;
    },
    [data, expireSession, notify, refresh],
  );

  const saveInvestment = useCallback(
    async (input: InvestmentInput, investmentId?: string) => {
      const result = investmentId
        ? await persist(
            () => window.financas.data.updateInvestment(investmentId, input),
            "Investimento atualizado!",
          )
        : await persist(
            () => window.financas.data.createInvestment(input),
            "Investimento adicionado à sua carteira!",
          );
      return result !== null;
    },
    [persist],
  );

  const deleteGoal = useCallback(
    async (goalId: string) => {
      await persist(() => window.financas.data.deleteGoal(goalId), "Objetivo excluído.");
    },
    [persist],
  );

  const deleteTransaction = useCallback(
    async (transactionId: string) => {
      await persist(() => window.financas.data.deleteTransaction(transactionId), "Movimentação excluída.");
    },
    [persist],
  );

  const deleteInvestment = useCallback(
    async (investmentId: string) => {
      await persist(() => window.financas.data.deleteInvestment(investmentId), "Investimento excluído.");
    },
    [persist],
  );

  const updateMonthlyGoal = useCallback(
    async (monthlyGoal: number) => {
      const result = await persist(
        () => window.financas.data.updateProfile({ monthlyGoal }),
        "Meta mensal atualizada!",
      );
      return result !== null;
    },
    [persist],
  );

  // -------------------------------------------------------------------------
  // Navegação e modais
  // -------------------------------------------------------------------------

  const navigate = useCallback((next: PageKey) => {
    setPage(next);
    setModal(null);
  }, []);

  const closeModal = useCallback(() => setModal(null), []);
  const openGoalModal = useCallback((goalId?: string) => setModal({ kind: "goal", goalId }), []);
  const openTransactionModal = useCallback(
    (options?: { goalId?: string | null; type?: TransactionType }) =>
      setModal({ kind: "transaction", goalId: options?.goalId, type: options?.type ?? "saved" }),
    [],
  );
  const openInvestmentModal = useCallback(
    (investmentId?: string) => setModal({ kind: "investment", investmentId }),
    [],
  );
  const confirm = useCallback((request: ConfirmRequest) => setModal({ kind: "confirm", request }), []);
  const setTheme = useCallback((next: Theme) => setThemeState(next), []);

  const summary = useMemo(() => (data ? summarize(data) : null), [data]);

  const contextValue = useMemo<AppContextValue | null>(() => {
    if (!user || !data || !summary) return null;
    return {
      user,
      data,
      summary,
      page,
      navigate,
      refresh,
      notify,
      signOut,
      theme,
      setTheme,
      openGoalModal,
      openTransactionModal,
      openInvestmentModal,
      confirm,
      closeModal,
      saveGoal,
      saveTransaction,
      saveInvestment,
      deleteGoal,
      deleteTransaction,
      deleteInvestment,
      updateMonthlyGoal,
    };
  }, [
    user,
    data,
    summary,
    page,
    navigate,
    refresh,
    notify,
    signOut,
    theme,
    setTheme,
    openGoalModal,
    openTransactionModal,
    openInvestmentModal,
    confirm,
    closeModal,
    saveGoal,
    saveTransaction,
    saveInvestment,
    deleteGoal,
    deleteTransaction,
    deleteInvestment,
    updateMonthlyGoal,
  ]);

  // -------------------------------------------------------------------------
  // Renderização
  // -------------------------------------------------------------------------

  if (phase === "checking" || phase === "loading") {
    return <Splash message={phase === "loading" ? "Carregando suas finanças..." : "Preparando tudo por aqui..."} />;
  }

  if (phase === "boot-error") {
    return (
      <>
        <BootError
          message={bootError}
          onRetry={() => {
            if (user) void loadForUser(user, true);
            else setPhase("auth");
          }}
          onExit={() => void signOut()}
        />
        <Toasts toasts={toasts} onDismiss={dismissToast} />
      </>
    );
  }

  if (phase === "auth" || !contextValue) {
    return (
      <>
        <AuthPage notice={authNotice} onNoticeConsumed={clearAuthNotice} onAuthenticated={handleAuthenticated} />
        <Toasts toasts={toasts} onDismiss={dismissToast} />
      </>
    );
  }

  return (
    <AppContext.Provider value={contextValue}>
      <div className="app-shell">
        <Sidebar />
        <div className="app-main">
          <Header />
          <main className="app-content" ref={contentRef}>
            <div className="app-content__inner">
              {page === "inicio" && <DashboardPage />}
              {page === "transacoes" && <TransactionsPage />}
              {page === "objetivos" && <GoalsPage />}
              {page === "investimentos" && <InvestmentsPage />}
              {page === "configuracoes" && <SettingsPage />}
            </div>
          </main>
        </div>

        {modal?.kind === "goal" && <GoalModal goalId={modal.goalId} />}
        {modal?.kind === "transaction" && (
          <TransactionModal presetGoalId={modal.goalId} presetType={modal.type} />
        )}
        {modal?.kind === "investment" && <InvestmentModal investmentId={modal.investmentId} />}
        {modal?.kind === "confirm" && <ConfirmModal request={modal.request} />}

        <Toasts toasts={toasts} onDismiss={dismissToast} />
      </div>
    </AppContext.Provider>
  );
}
