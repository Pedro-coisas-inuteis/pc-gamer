import { useMemo, useState } from "react";
import { useApp } from "@/app/AppContext";
import { AllocationDonut, PerformanceBarChart } from "@/components/Charts";
import { EmptyBlock } from "@/components/EmptyBlock";
import { DotsMenu } from "@/components/Menu";
import { Panel } from "@/components/Panel";
import { PixelButton } from "@/components/PixelButton";
import { PixIcon } from "@/components/PixIcon";
import { ProgressBar } from "@/components/ProgressBar";
import { CATEGORIES, CATEGORY_LIST, QUICK_GUIDE, goalIconName } from "@/lib/categories";
import {
  buildAllocation,
  buildMonthlyEvolution,
  computeGoalsProgress,
  round2,
  sortGoalProgress,
} from "@/lib/finance";
import { formatBRL, formatDateBR, formatPercent, formatSignedPercent } from "@/lib/format";
import { INVESTMENT_TIPS, pickTip } from "@/lib/tips";

export function InvestmentsPage() {
  const {
    data,
    navigate,
    openGoalModal,
    openInvestmentModal,
    openTransactionModal,
    confirm,
    deleteGoal,
    deleteInvestment,
  } = useApp();
  const [months, setMonths] = useState<6 | 12>(6);
  const [tipOffset, setTipOffset] = useState(0);

  const baseTip = pickTip(INVESTMENT_TIPS);
  const tip = INVESTMENT_TIPS[(INVESTMENT_TIPS.indexOf(baseTip) + tipOffset) % INVESTMENT_TIPS.length];

  const investments = useMemo(
    () => [...data.investments].sort((a, b) => b.currentValue - a.currentValue),
    [data.investments],
  );
  const goalProgress = useMemo(
    () => sortGoalProgress([...computeGoalsProgress(data.goals, data.transactions).values()]).slice(0, 3),
    [data.goals, data.transactions],
  );
  const points = useMemo(
    () => buildMonthlyEvolution(data.transactions, data.investments, months),
    [data.transactions, data.investments, months],
  );
  const hasPerformance = data.investments.length > 0 && points.some((point) => point.invested > 0);
  const allocation = useMemo(() => buildAllocation(data.investments), [data.investments]);
  const allocationTotal = round2(allocation.reduce((sum, slice) => sum + slice.value, 0));

  return (
    <div className="page investments">
      <div className="two-col">
        <Panel className="dash-card" innerClassName="dash-card__in">
          <div className="card-head">
            <div className="card-head__title">
              <PixIcon name="bars-heading" size={36} />
              <h2>Meus Investimentos</h2>
            </div>
            <PixelButton
              size="sm"
              iconLeft={<PixIcon name="plus" size={15} />}
              onClick={() => openInvestmentModal()}
            >
              Adicionar
            </PixelButton>
          </div>

          {investments.length > 0 ? (
            <ul className="inv-list">
              {investments.map((investment) => {
                const info = CATEGORIES[investment.category];
                const gain = investment.currentValue - investment.amountInvested;
                const gainPct =
                  investment.amountInvested > 0 ? (gain / investment.amountInvested) * 100 : null;
                const neutral = gainPct === null || Math.abs(gainPct) < 0.005;
                const up = gain > 0;
                return (
                  <li key={investment.id} className="inv-row">
                    <button
                      type="button"
                      className="inv-row__main"
                      onClick={() => openInvestmentModal(investment.id)}
                      title="Editar investimento"
                    >
                      <span className="inv-icon" style={{ background: `${info.color}2b` }}>
                        <PixIcon name={info.icon} size={42} />
                      </span>
                      <span className="inv-row__text">
                        <span className="inv-row__name">{investment.name}</span>
                        <span className="inv-row__cat">
                          {info.label} • {formatDateBR(investment.investedOn)}
                        </span>
                      </span>
                      <span className="inv-row__figures">
                        <span className="inv-row__value">{formatBRL(investment.currentValue)}</span>
                        {neutral ? (
                          <span className="delta delta--neutral">Sem variação</span>
                        ) : (
                          <span className={`delta ${up ? "delta--up" : "delta--down"}`}>
                            <PixIcon name={up ? "caret-up" : "caret-down"} size={12} />
                            {formatSignedPercent(gainPct ?? 0, 2)}
                          </span>
                        )}
                      </span>
                    </button>
                    <DotsMenu
                      label={`Opções de ${investment.name}`}
                      actions={[
                        { label: "Editar", icon: "edit", onSelect: () => openInvestmentModal(investment.id) },
                        {
                          label: "Excluir",
                          icon: "trash",
                          danger: true,
                          onSelect: () =>
                            confirm({
                              title: "Excluir investimento?",
                              message: `“${investment.name}” será removido da sua carteira, dos gráficos e do histórico.`,
                              confirmLabel: "Excluir",
                              onConfirm: () => deleteInvestment(investment.id),
                            }),
                        },
                      ]}
                    />
                  </li>
                );
              })}
            </ul>
          ) : (
            <EmptyBlock
              icon="stocks"
              title="Você ainda não registrou investimentos"
              text="Adicione o que você já investe — mesmo que seja pouco — para ver sua carteira, os gráficos e a variação de cada categoria."
              action={
                <PixelButton
                  size="sm"
                  iconLeft={<PixIcon name="plus" size={15} />}
                  onClick={() => openInvestmentModal()}
                >
                  Adicionar investimento
                </PixelButton>
              }
            />
          )}
        </Panel>

        <Panel className="dash-card" innerClassName="dash-card__in">
          <div className="card-head">
            <div className="card-head__title">
              <PixIcon name="target-heading" size={36} />
              <h2>Meus Objetivos</h2>
            </div>
            <button type="button" className="link-more" onClick={() => navigate("objetivos")}>
              Ver todos
              <PixIcon name="arrow-right" size={18} />
            </button>
          </div>

          {goalProgress.length > 0 ? (
            <ul className="goal-mini-list">
              {goalProgress.map((progress, index) => (
                <li key={progress.goal.id} className="goal-mini">
                  <button type="button" className="goal-mini__main" onClick={() => navigate("objetivos")}>
                    <span className="goal-mini__icon">
                      <PixIcon name={goalIconName(progress.goal.icon)} size={62} />
                    </span>
                    <span className="goal-mini__body">
                      <span className="goal-mini__name">{progress.goal.name}</span>
                      <span className="goal-mini__target">{formatBRL(progress.goal.targetAmount)}</span>
                      <span className="goal-mini__bar">
                        <ProgressBar
                          value={progress.pct}
                          tone={progress.completed ? "gold" : index === 0 ? "mint" : "blue"}
                          height={16}
                          label={`Progresso de ${progress.goal.name}`}
                        />
                        <strong>{Math.min(Math.round(progress.rawPct), 999)}%</strong>
                      </span>
                      <span className={`goal-mini__left ${progress.completed ? "is-done" : ""}`}>
                        {progress.completed ? "Meta atingida!" : `Faltam: ${formatBRL(progress.remaining)}`}
                      </span>
                    </span>
                  </button>
                  <DotsMenu
                    label={`Opções de ${progress.goal.name}`}
                    actions={[
                      {
                        label: "Guardar dinheiro",
                        icon: "circle-plus",
                        onSelect: () => openTransactionModal({ goalId: progress.goal.id, type: "saved" }),
                      },
                      { label: "Editar objetivo", icon: "edit", onSelect: () => openGoalModal(progress.goal.id) },
                      {
                        label: "Excluir objetivo",
                        icon: "trash",
                        danger: true,
                        onSelect: () =>
                          confirm({
                            title: "Excluir objetivo?",
                            message: `“${progress.goal.name}” será excluído. As movimentações continuam no seu histórico, mas deixam de ficar vinculadas a ele.`,
                            confirmLabel: "Excluir objetivo",
                            onConfirm: () => deleteGoal(progress.goal.id),
                          }),
                      },
                    ]}
                  />
                </li>
              ))}
            </ul>
          ) : (
            <EmptyBlock
              icon="target-heading"
              title="Nenhum objetivo ainda"
              text="Crie objetivos para dar destino ao seu dinheiro e acompanhar o progresso até a conquista."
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
      </div>

      <div className="two-col">
        <Panel className="dash-card" innerClassName="dash-card__in">
          <div className="card-head">
            <div className="card-head__title">
              <PixIcon name="trend-heading" size={36} />
              <h2>Desempenho dos Investimentos</h2>
            </div>
            <label className="pill-select">
              <span className="sr-only">Período do gráfico</span>
              <select value={months} onChange={(event) => setMonths(Number(event.target.value) === 12 ? 12 : 6)}>
                <option value={6}>Últimos 6 meses</option>
                <option value={12}>Últimos 12 meses</option>
              </select>
              <PixIcon name="chevron-down" size={16} />
            </label>
          </div>
          {hasPerformance ? (
            <PerformanceBarChart points={points} />
          ) : (
            <EmptyBlock
              icon="trend-heading"
              title="Seu desempenho vai aparecer aqui"
              text="Registre seus investimentos com a data em que foram feitos para acompanhar quanto você já investiu ao longo dos meses."
              action={
                <PixelButton
                  size="sm"
                  iconLeft={<PixIcon name="plus" size={15} />}
                  onClick={() => openInvestmentModal()}
                >
                  Adicionar investimento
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
              onClick={() => setTipOffset((value) => (value + 1) % INVESTMENT_TIPS.length)}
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

      <Panel className="dash-card alloc-card" innerClassName="dash-card__in">
        <div className="card-head">
          <div className="card-head__title">
            <PixIcon name="pie" size={30} />
            <h2>Alocação da Carteira</h2>
          </div>
          <span className="card-head__note">Como o seu dinheiro está distribuído hoje</span>
        </div>
        {allocation.length > 0 ? (
          <AllocationDonut slices={allocation} total={allocationTotal} />
        ) : (
          <EmptyBlock
            icon="pie"
            title="Sua carteira está vazia"
            text="Adicione seus investimentos para ver a distribuição por categoria em um gráfico de rosca."
            action={
              <PixelButton
                size="sm"
                iconLeft={<PixIcon name="plus" size={15} />}
                onClick={() => openInvestmentModal()}
              >
                Adicionar investimento
              </PixelButton>
            }
          />
        )}
      </Panel>

      <section className="learn-section">
        <div className="section-head">
          <h2 className="section-head__title">Aprenda sobre investimentos</h2>
          <p className="section-head__sub">
            Entenda cada categoria em linguagem simples, sem termos complicados. O risco mostra o quanto o valor pode
            oscilar.
          </p>
        </div>

        <div className="category-grid">
          {CATEGORY_LIST.map((category) => (
            <Panel key={category.id} className="cat-card" innerClassName="cat-card__in">
              <div className="cat-card__head">
                <span className="cat-card__icon" style={{ background: `${category.color}2e` }}>
                  <PixIcon name={category.icon} size={42} />
                </span>
                <div className="cat-card__titles">
                  <h3 className="cat-card__name">{category.label}</h3>
                  <span className={`risk risk--${category.riskLevel}`}>
                    {category.risk === "Baixo"
                      ? "Risco baixo"
                      : category.risk === "Médio"
                        ? "Risco médio"
                        : "Risco alto"}
                  </span>
                </div>
              </div>
              <p className="cat-card__desc">{category.description}</p>
              <p className="cat-card__examples">
                <strong>Exemplos:</strong> {category.examples}
              </p>
              <p className="cat-card__tip">
                <PixIcon name="bulb-small" size={20} />
                <span>{category.tip}</span>
              </p>
            </Panel>
          ))}
        </div>
      </section>

      <Panel className="dash-card guide-card" innerClassName="dash-card__in">
        <div className="card-head">
          <div className="card-head__title">
            <PixIcon name="graduation" size={32} />
            <h2>Guia rápido para começar</h2>
          </div>
          <span className="card-head__note">Quatro passos simples para quem está começando</span>
        </div>
        <ol className="guide-grid">
          {QUICK_GUIDE.map((step) => (
            <li key={step.step} className="guide-step">
              <span className={`guide-step__num guide-step__num--${step.step % 2 === 1 ? "mint" : "blue"}`}>
                {step.step}
              </span>
              <h3>{step.title}</h3>
              <p>{step.text}</p>
            </li>
          ))}
        </ol>
      </Panel>
    </div>
  );
}
