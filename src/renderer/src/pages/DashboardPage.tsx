import { useMemo, useState, type ReactNode } from "react";
import { useApp } from "@/app/AppContext";
import { ActivityRow } from "@/components/ActivityRow";
import { SummaryBarChart } from "@/components/Charts";
import { EmptyBlock } from "@/components/EmptyBlock";
import { Panel } from "@/components/Panel";
import { PixelButton } from "@/components/PixelButton";
import { PixIcon, type IconName } from "@/components/PixIcon";
import { ProgressBar } from "@/components/ProgressBar";
import { categoryLabel, goalIconName } from "@/lib/categories";
import {
  buildActivities,
  buildMonthlyEvolution,
  computeGoalsProgress,
  sortGoalProgress,
} from "@/lib/finance";
import { formatBRL, formatPercent, formatSignedPercent, valueFontSize } from "@/lib/format";
import { DASHBOARD_TIPS, pickTip } from "@/lib/tips";

function StatCard({
  icon,
  label,
  value,
  foot,
}: {
  icon: IconName;
  label: string;
  value: string;
  foot: ReactNode;
}) {
  return (
    <Panel className="stat-card" innerClassName="stat-card__in">
      <PixIcon name={icon} size={54} className="stat-card__icon" />
      <div className="stat-card__body">
        <span className="stat-card__label">{label}</span>
        <strong className="stat-card__value" title={value} style={{ fontSize: valueFontSize(value) }}>
          {value}
        </strong>
        {foot}
      </div>
    </Panel>
  );
}

function Foot({ tone, icon, children }: { tone: "positive" | "blue" | "muted"; icon?: IconName; children: ReactNode }) {
  return (
    <span className={`stat-card__foot stat-card__foot--${tone}`}>
      {icon && <PixIcon name={icon} size={14} />}
      <span className="stat-card__foot-text">{children}</span>
    </span>
  );
}

export function DashboardPage() {
  const { data, summary, navigate, openGoalModal, openTransactionModal } = useApp();
  const [months, setMonths] = useState<6 | 12>(6);
  const [tipOffset, setTipOffset] = useState(0);

  const baseTip = pickTip(DASHBOARD_TIPS);
  const tip = DASHBOARD_TIPS[(DASHBOARD_TIPS.indexOf(baseTip) + tipOffset) % DASHBOARD_TIPS.length];

  const points = useMemo(
    () => buildMonthlyEvolution(data.transactions, data.investments, months),
    [data.transactions, data.investments, months],
  );
  const hasChartData = points.some((point) => point.saved > 0 || point.invested > 0);

  const activities = useMemo(
    () => buildActivities(data.transactions, data.investments, data.goals, categoryLabel),
    [data.transactions, data.investments, data.goals],
  );
  const recent = activities.slice(0, 4);

  const goalProgress = useMemo(
    () => sortGoalProgress([...computeGoalsProgress(data.goals, data.transactions).values()]),
    [data.goals, data.transactions],
  );
  const previewGoals = goalProgress.slice(0, 2);

  // Rodapé de "Já juntei"
  let savedFoot: ReactNode;
  if (summary.savedGrowthPct !== null) {
    const up = summary.savedGrowthPct >= 0;
    savedFoot = (
      <Foot tone={up ? "positive" : "blue"} icon={up ? "caret-up" : "caret-down"}>
        {formatSignedPercent(summary.savedGrowthPct)} este mês
      </Foot>
    );
  } else if (summary.savedThisMonth > 0) {
    savedFoot = (
      <Foot tone="positive" icon="caret-up">
        Você começou este mês!
      </Foot>
    );
  } else {
    savedFoot = <Foot tone="muted">Comece a guardar hoje</Foot>;
  }

  // Rodapé de "Já investi"
  let investedFoot: ReactNode;
  if (summary.investedCount === 0 || summary.investedGainPct === null) {
    investedFoot = <Foot tone="muted">Nenhum investimento ainda</Foot>;
  } else if (Math.abs(summary.investedGain) < 0.005) {
    investedFoot = <Foot tone="muted">Sem variação por enquanto</Foot>;
  } else {
    const up = summary.investedGain > 0;
    investedFoot = (
      <Foot tone={up ? "positive" : "blue"} icon={up ? "caret-up" : "caret-down"}>
        {formatSignedPercent(summary.investedGainPct)} vs. investido
      </Foot>
    );
  }

  // Rodapé de "Pretendo guardar"
  let monthlyFoot: ReactNode;
  if (summary.monthlyGoal > 0 && summary.monthlyGoalPct !== null) {
    const hit = summary.monthlyGoalPct >= 100;
    monthlyFoot = (
      <Foot tone={hit ? "positive" : "blue"} icon={hit ? "caret-up" : undefined}>
        {formatPercent(summary.monthlyGoalPct, 0)} da meta do mês
      </Foot>
    );
  } else {
    monthlyFoot = <Foot tone="muted">Sem meta mensal definida</Foot>;
  }

  // Rodapé de "Objetivos ativos"
  let goalsFoot: ReactNode;
  if (summary.totalGoals === 0) {
    goalsFoot = <Foot tone="muted">Crie seu primeiro objetivo</Foot>;
  } else if (summary.completedGoals > 0) {
    goalsFoot = (
      <Foot tone="positive" icon="check">
        {summary.completedGoals} {summary.completedGoals === 1 ? "concluído" : "concluídos"}
      </Foot>
    );
  } else {
    goalsFoot = (
      <Foot tone="blue">
        {summary.activeGoals} {summary.activeGoals === 1 ? "em andamento" : "em andamento"}
      </Foot>
    );
  }

  return (
    <div className="page dashboard">
      <div className="stats-grid">
        <StatCard icon="wallet" label="Já juntei" value={formatBRL(summary.savedTotal)} foot={savedFoot} />
        <StatCard icon="stocks" label="Já investi" value={formatBRL(summary.investedCurrent)} foot={investedFoot} />
        <StatCard icon="piggy" label="Pretendo guardar" value={formatBRL(summary.monthlyGoal)} foot={monthlyFoot} />
        <StatCard icon="star" label="Objetivos ativos" value={String(summary.activeGoals)} foot={goalsFoot} />
      </div>

      <div className="two-col">
        <Panel className="dash-card" innerClassName="dash-card__in">
          <div className="card-head">
            <div className="card-head__title">
              <PixIcon name="chart-mini" size={34} />
              <h2>Resumo Financeiro</h2>
            </div>
            <label className="pill-select">
              <span className="sr-only">Período do gráfico</span>
              <select
                value={months}
                onChange={(event) => setMonths(Number(event.target.value) === 12 ? 12 : 6)}
              >
                <option value={6}>Últimos 6 meses</option>
                <option value={12}>Últimos 12 meses</option>
              </select>
              <PixIcon name="chevron-down" size={16} />
            </label>
          </div>
          {hasChartData ? (
            <>
              <SummaryBarChart points={points} />
              <div className="chart-legend">
                <span className="chart-legend__item">
                  <i style={{ background: "#6cd8a7" }} />
                  Guardado
                </span>
                <span className="chart-legend__item">
                  <i style={{ background: "#8dcaf9" }} />
                  Investido
                </span>
              </div>
            </>
          ) : (
            <EmptyBlock
              icon="chart-mini"
              title="Seu resumo vai aparecer aqui"
              text="Registre quanto você guardou ou investiu para acompanhar a evolução mês a mês."
              action={
                <PixelButton
                  size="sm"
                  iconLeft={<PixIcon name="plus" size={15} />}
                  onClick={() => openTransactionModal()}
                >
                  Nova movimentação
                </PixelButton>
              }
            />
          )}
        </Panel>

        <Panel className="dash-card" innerClassName="dash-card__in">
          <div className="card-head">
            <div className="card-head__title">
              <PixIcon name="clipboard" size={34} />
              <h2>Últimas Transações</h2>
            </div>
            <button type="button" className="link-more" onClick={() => navigate("transacoes")}>
              Ver todas
              <PixIcon name="arrow-right" size={18} />
            </button>
          </div>
          {recent.length > 0 ? (
            <ul className="activity-list">
              {recent.map((item) => (
                <ActivityRow key={item.id} item={item} />
              ))}
            </ul>
          ) : (
            <EmptyBlock
              icon="clipboard"
              title="Nenhuma transação ainda"
              text="Guarde dinheiro para um objetivo ou registre um investimento para começar."
              action={
                <PixelButton
                  size="sm"
                  iconLeft={<PixIcon name="plus" size={15} />}
                  onClick={() => openTransactionModal()}
                >
                  Nova movimentação
                </PixelButton>
              }
            />
          )}
        </Panel>
      </div>

      <div className="two-col">
        <Panel className="dash-card" innerClassName="dash-card__in">
          <div className="card-head">
            <div className="card-head__title">
              <PixIcon name="target-mini" size={34} />
              <h2>Meus Objetivos</h2>
            </div>
            <button type="button" className="link-more" onClick={() => navigate("objetivos")}>
              Ver todos
              <PixIcon name="arrow-right" size={18} />
            </button>
          </div>
          {previewGoals.length > 0 ? (
            <ul className="goal-preview">
              {previewGoals.map((progress, index) => (
                <li key={progress.goal.id}>
                  <button type="button" className="goal-preview__row" onClick={() => navigate("objetivos")}>
                    <span className="goal-preview__icon">
                      <PixIcon name={goalIconName(progress.goal.icon)} size={56} />
                    </span>
                    <span className="goal-preview__body">
                      <span className="goal-preview__name">{progress.goal.name}</span>
                      <span className="goal-preview__amounts">
                        {formatBRL(progress.saved)} / {formatBRL(progress.goal.targetAmount)}
                      </span>
                      <span className="goal-preview__bar">
                        <ProgressBar
                          value={progress.pct}
                          tone={progress.completed ? "gold" : index === 0 ? "mint" : "blue"}
                          height={16}
                          label={`Progresso de ${progress.goal.name}`}
                        />
                        <strong>{Math.min(Math.round(progress.rawPct), 999)}%</strong>
                      </span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyBlock
              icon="target-heading"
              title="Nenhum objetivo ainda"
              text="Dê nome a um sonho, defina quanto custa e acompanhe o progresso até conquistar."
              action={
                <PixelButton
                  size="sm"
                  iconLeft={<PixIcon name="plus" size={15} />}
                  onClick={() => openGoalModal()}
                >
                  Criar objetivo
                </PixelButton>
              }
            />
          )}
        </Panel>

        <Panel className="dash-card tip-card" innerClassName="dash-card__in">
          <div className="card-head">
            <div className="card-head__title">
              <PixIcon name="bulb-small" size={32} />
              <h2>Dica do Dia</h2>
            </div>
            <button
              type="button"
              className="link-more"
              onClick={() => setTipOffset((value) => (value + 1) % DASHBOARD_TIPS.length)}
            >
              Outra dica
              <PixIcon name="arrow-right" size={18} />
            </button>
          </div>
          <div className="tip-panel">
            <PixIcon name="bulb-big" size={132} className="tip-panel__bulb" />
            <div className="tip-panel__text">
              <h3>{tip.title}</h3>
              <p>{tip.text}</p>
            </div>
          </div>
        </Panel>
      </div>
    </div>
  );
}
