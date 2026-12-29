// Cálculos financeiros do Finanças+ (tudo derivado dos dados brutos do usuário).

import type { AppData, Goal, Investment, InvestmentCategory, Transaction } from "@shared/types";
import {
  MONTHS_PT,
  formatBRL,
  formatDateBR,
  parseISODate,
  toISODate,
} from "./format";

export const round2 = (value: number): number => Math.round((value + Number.EPSILON) * 100) / 100;

export function startOfMonth(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

export function addMonths(date: Date, delta: number): Date {
  return new Date(date.getFullYear(), date.getMonth() + delta, 1);
}

export function monthKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

// ---------------------------------------------------------------------------
// Objetivos
// ---------------------------------------------------------------------------

export interface GoalProgress {
  goal: Goal;
  saved: number;
  remaining: number;
  /** Percentual limitado entre 0 e 100 (para barras de progresso). */
  pct: number;
  /** Percentual real, podendo passar de 100. */
  rawPct: number;
  completed: boolean;
  contributions: number;
}

export function computeGoalProgress(goal: Goal, transactions: Transaction[]): GoalProgress {
  let saved = 0;
  let contributions = 0;
  for (const t of transactions) {
    if (t.goalId !== goal.id) continue;
    contributions += 1;
    saved += t.type === "saved" ? t.amount : -t.amount;
  }
  saved = round2(saved);
  const remaining = round2(Math.max(goal.targetAmount - saved, 0));
  const rawPct = goal.targetAmount > 0 ? (saved / goal.targetAmount) * 100 : 0;
  return {
    goal,
    saved,
    remaining,
    pct: Math.max(0, Math.min(rawPct, 100)),
    rawPct,
    completed: goal.targetAmount > 0 && saved >= goal.targetAmount,
    contributions,
  };
}

export function computeGoalsProgress(goals: Goal[], transactions: Transaction[]): Map<string, GoalProgress> {
  const map = new Map<string, GoalProgress>();
  for (const goal of goals) map.set(goal.id, computeGoalProgress(goal, transactions));
  return map;
}

/** Ativos primeiro (prazo mais próximo primeiro), concluídos por último. */
export function sortGoalProgress(list: GoalProgress[]): GoalProgress[] {
  return [...list].sort((a, b) => {
    if (a.completed !== b.completed) return a.completed ? 1 : -1;
    if (!a.completed) {
      const ad = a.goal.deadline ?? "9999-12-31";
      const bd = b.goal.deadline ?? "9999-12-31";
      if (ad !== bd) return ad < bd ? -1 : 1;
    }
    return a.goal.createdAt.localeCompare(b.goal.createdAt);
  });
}

export type GoalSimulationKind = "completed" | "deadline" | "overdue" | "monthlyGoal" | "none";

export interface GoalSimulation {
  kind: GoalSimulationKind;
  message: string;
  monthlyNeeded: number | null;
  monthsLeft: number | null;
  monthsToGoal: number | null;
  completionDate: Date | null;
}

export interface GoalSimulationInput {
  targetAmount: number;
  deadline: string | null;
  saved: number;
}

/** Simula quanto guardar por mês (com prazo) ou quando o objetivo é atingido (com meta mensal). */
export function simulateGoalValues(
  input: GoalSimulationInput,
  monthlyGoal: number,
  ref: Date = new Date(),
): GoalSimulation {
  const target = input.targetAmount;
  const saved = input.saved;
  const remaining = Math.max(target - saved, 0);

  if (target > 0 && saved >= target) {
    return {
      kind: "completed",
      message: "Objetivo conquistado! Curta cada passo dessa conquista.",
      monthlyNeeded: 0,
      monthsLeft: 0,
      monthsToGoal: 0,
      completionDate: null,
    };
  }

  if (input.deadline) {
    const d = parseISODate(input.deadline);
    const deadlineEnd = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 23, 59, 59);
    if (deadlineEnd.getTime() < ref.getTime()) {
      return {
        kind: "overdue",
        message: `O prazo terminou em ${formatDateBR(input.deadline)}. Ajuste a data ou continue guardando aos poucos.`,
        monthlyNeeded: null,
        monthsLeft: 0,
        monthsToGoal: null,
        completionDate: null,
      };
    }
    const days = (deadlineEnd.getTime() - ref.getTime()) / 86_400_000;
    const monthsLeft = Math.max(1, Math.ceil(days / 30.4375));
    const monthlyNeeded = round2(remaining / monthsLeft);
    return {
      kind: "deadline",
      message: `Guarde ${formatBRL(monthlyNeeded)} por mês para conquistar até ${MONTHS_PT[d.getMonth()]}/${d.getFullYear()}.`,
      monthlyNeeded,
      monthsLeft,
      monthsToGoal: null,
      completionDate: null,
    };
  }

  if (monthlyGoal > 0 && remaining > 0) {
    const monthsToGoal = Math.max(1, Math.ceil(remaining / monthlyGoal));
    const completionDate = addMonths(ref, monthsToGoal);
    return {
      kind: "monthlyGoal",
      message: `Guardando ${formatBRL(monthlyGoal)} por mês, você conquista em ${monthsToGoal} ${
        monthsToGoal === 1 ? "mês" : "meses"
      } (${MONTHS_PT[completionDate.getMonth()]}/${completionDate.getFullYear()}).`,
      monthlyNeeded: monthlyGoal,
      monthsLeft: null,
      monthsToGoal,
      completionDate,
    };
  }

  return {
    kind: "none",
    message: "Sem prazo definido. Coloque um prazo ou defina sua meta mensal em Configurações para ver a simulação.",
    monthlyNeeded: null,
    monthsLeft: null,
    monthsToGoal: null,
    completionDate: null,
  };
}

export function simulateGoal(progress: GoalProgress, monthlyGoal: number, ref: Date = new Date()): GoalSimulation {
  return simulateGoalValues(
    { targetAmount: progress.goal.targetAmount, deadline: progress.goal.deadline, saved: progress.saved },
    monthlyGoal,
    ref,
  );
}

// ---------------------------------------------------------------------------
// Resumo geral
// ---------------------------------------------------------------------------

export interface FinanceSummary {
  savedTotal: number;
  savedThisMonth: number;
  savedPrevMonth: number;
  savedGrowthPct: number | null;
  withdrawnTotal: number;
  investedCost: number;
  investedCurrent: number;
  investedGain: number;
  investedGainPct: number | null;
  investedCount: number;
  monthlyGoal: number;
  monthlyGoalPct: number | null;
  totalWealth: number;
  activeGoals: number;
  completedGoals: number;
  totalGoals: number;
}

export function summarize(data: AppData, ref: Date = new Date()): FinanceSummary {
  const thisKey = monthKey(ref);
  const prevKey = monthKey(addMonths(ref, -1));

  let savedTotal = 0;
  let savedThisMonth = 0;
  let savedPrevMonth = 0;
  let withdrawnTotal = 0;

  for (const t of data.transactions) {
    const signed = t.type === "saved" ? t.amount : -t.amount;
    savedTotal += signed;
    if (t.type === "withdrawal") withdrawnTotal += t.amount;
    const key = t.occurredOn.slice(0, 7);
    if (key === thisKey) savedThisMonth += signed;
    if (key === prevKey) savedPrevMonth += signed;
  }

  savedTotal = round2(savedTotal);
  savedThisMonth = round2(savedThisMonth);
  savedPrevMonth = round2(savedPrevMonth);
  withdrawnTotal = round2(withdrawnTotal);

  // Crescimento do saldo guardado em relação ao fim do mês anterior.
  const balanceBeforeThisMonth = round2(savedTotal - savedThisMonth);
  const savedGrowthPct =
    balanceBeforeThisMonth > 0 ? round2(((savedTotal - balanceBeforeThisMonth) / balanceBeforeThisMonth) * 100) : null;

  let investedCost = 0;
  let investedCurrent = 0;
  for (const inv of data.investments) {
    investedCost += inv.amountInvested;
    investedCurrent += inv.currentValue;
  }
  investedCost = round2(investedCost);
  investedCurrent = round2(investedCurrent);
  const investedGain = round2(investedCurrent - investedCost);
  const investedGainPct = investedCost > 0 ? round2((investedGain / investedCost) * 100) : null;

  const goals = data.goals.map((g) => computeGoalProgress(g, data.transactions));
  const completedGoals = goals.filter((g) => g.completed).length;
  const monthlyGoal = round2(data.profile.monthlyGoal || 0);
  const monthlyGoalPct = monthlyGoal > 0 ? round2((savedThisMonth / monthlyGoal) * 100) : null;

  return {
    savedTotal,
    savedThisMonth,
    savedPrevMonth,
    savedGrowthPct,
    withdrawnTotal,
    investedCost,
    investedCurrent,
    investedGain,
    investedGainPct,
    investedCount: data.investments.length,
    monthlyGoal,
    monthlyGoalPct,
    totalWealth: round2(Math.max(savedTotal, 0) + investedCurrent),
    activeGoals: goals.length - completedGoals,
    completedGoals,
    totalGoals: goals.length,
  };
}

// ---------------------------------------------------------------------------
// Séries mensais (gráficos)
// ---------------------------------------------------------------------------

export interface MonthPoint {
  key: string;
  label: string;
  /** Total guardado acumulado até o fim do mês. */
  saved: number;
  /** Total investido (custo) acumulado até o fim do mês. */
  invested: number;
  /** Quanto foi guardado (líquido) naquele mês. */
  savedAdded: number;
  /** Quanto foi investido naquele mês. */
  investedAdded: number;
}

export function buildMonthlyEvolution(
  transactions: Transaction[],
  investments: Investment[],
  months = 6,
  ref: Date = new Date(),
): MonthPoint[] {
  const base = startOfMonth(ref);
  const points: MonthPoint[] = [];

  for (let i = months - 1; i >= 0; i--) {
    const start = addMonths(base, -i);
    const end = new Date(start.getFullYear(), start.getMonth() + 1, 0);
    const endISO = toISODate(end);
    const key = monthKey(start);

    let saved = 0;
    let invested = 0;
    let savedAdded = 0;
    let investedAdded = 0;

    for (const t of transactions) {
      if (t.occurredOn > endISO) continue;
      const signed = t.type === "saved" ? t.amount : -t.amount;
      saved += signed;
      if (t.occurredOn.slice(0, 7) === key) savedAdded += signed;
    }
    for (const inv of investments) {
      if (inv.investedOn > endISO) continue;
      invested += inv.amountInvested;
      if (inv.investedOn.slice(0, 7) === key) investedAdded += inv.amountInvested;
    }

    points.push({
      key,
      label: MONTHS_PT[start.getMonth()],
      saved: round2(Math.max(saved, 0)),
      invested: round2(invested),
      savedAdded: round2(savedAdded),
      investedAdded: round2(investedAdded),
    });
  }

  return points;
}

// ---------------------------------------------------------------------------
// Alocação da carteira
// ---------------------------------------------------------------------------

export interface AllocationSlice {
  category: InvestmentCategory;
  value: number;
  pct: number;
}

/** Distribuição do valor atual dos investimentos por categoria. */
export function buildAllocation(investments: Investment[]): AllocationSlice[] {
  const totals = new Map<InvestmentCategory, number>();
  let sum = 0;
  for (const inv of investments) {
    const value = Math.max(inv.currentValue, 0);
    totals.set(inv.category, (totals.get(inv.category) ?? 0) + value);
    sum += value;
  }
  if (sum <= 0) return [];
  return [...totals.entries()]
    .filter(([, value]) => value > 0)
    .map(([category, value]) => ({ category, value: round2(value), pct: round2((value / sum) * 100) }))
    .sort((a, b) => b.value - a.value);
}

// ---------------------------------------------------------------------------
// Atividades unificadas (transações + investimentos)
// ---------------------------------------------------------------------------

export type ActivityKind = "saved" | "withdrawal" | "investment";

export interface ActivityItem {
  id: string;
  kind: ActivityKind;
  title: string;
  /** Rótulo curto: "Guardado", "Resgate" ou "Investimento". */
  label: string;
  /** Nome do objetivo (quando houver) ou categoria do investimento. */
  detail: string | null;
  category: InvestmentCategory | null;
  amount: number;
  date: string;
  createdAt: string;
  goalId: string | null;
  transactionId: string | null;
  investmentId: string | null;
}

export function buildActivities(
  transactions: Transaction[],
  investments: Investment[],
  goals: Goal[],
  categoryLabel: (category: InvestmentCategory) => string,
): ActivityItem[] {
  const goalNames = new Map(goals.map((g) => [g.id, g.name]));
  const items: ActivityItem[] = [];

  for (const t of transactions) {
    const isSaved = t.type === "saved";
    const goalId = t.goalId && goalNames.has(t.goalId) ? t.goalId : null;
    items.push({
      id: `tx-${t.id}`,
      kind: isSaved ? "saved" : "withdrawal",
      title: t.description.trim() || (isSaved ? "Dinheiro guardado" : "Resgate de dinheiro"),
      label: isSaved ? "Guardado" : "Resgate",
      detail: goalId ? goalNames.get(goalId) ?? null : null,
      category: null,
      amount: t.amount,
      date: t.occurredOn,
      createdAt: t.createdAt,
      goalId,
      transactionId: t.id,
      investmentId: null,
    });
  }

  for (const inv of investments) {
    items.push({
      id: `inv-${inv.id}`,
      kind: "investment",
      title: inv.name,
      label: "Investimento",
      detail: categoryLabel(inv.category),
      category: inv.category,
      amount: inv.amountInvested,
      date: inv.investedOn,
      createdAt: inv.createdAt,
      goalId: null,
      transactionId: null,
      investmentId: inv.id,
    });
  }

  return items.sort((a, b) => {
    if (a.date !== b.date) return a.date < b.date ? 1 : -1;
    return b.createdAt.localeCompare(a.createdAt);
  });
}
