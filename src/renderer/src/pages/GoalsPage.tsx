import { useMemo } from "react";
import { useApp } from "@/app/AppContext";
import { EmptyBlock } from "@/components/EmptyBlock";
import { DotsMenu } from "@/components/Menu";
import { Panel } from "@/components/Panel";
import { PixelButton } from "@/components/PixelButton";
import { PixIcon } from "@/components/PixIcon";
import { ProgressBar } from "@/components/ProgressBar";
import { goalIconName } from "@/lib/categories";
import {
  computeGoalsProgress,
  round2,
  simulateGoalValues,
  sortGoalProgress,
  type GoalProgress,
} from "@/lib/finance";
import { formatBRL, formatDateBR, valueFontSize } from "@/lib/format";

function GoalCard({ progress, index }: { progress: GoalProgress; index: number }) {
  const { data, openGoalModal, openTransactionModal, confirm, deleteGoal } = useApp();
  const { goal } = progress;
  const simulation = simulateGoalValues(
    { targetAmount: goal.targetAmount, deadline: goal.deadline, saved: progress.saved },
    data.profile.monthlyGoal,
  );
  const tone = progress.completed ? "gold" : index % 2 === 0 ? "mint" : "blue";
  const pctDisplay = Math.min(Math.round(progress.rawPct), 999);
  const extra = round2(progress.saved - goal.targetAmount);

  return (
    <Panel
      className={["goal-card", progress.completed ? "goal-card--done" : ""].filter(Boolean).join(" ")}
      innerClassName="goal-card__in"
    >
      <div className="goal-card__top">
        <span className="goal-card__icon">
          <PixIcon name={goalIconName(goal.icon)} size={58} />
        </span>
        <div className="goal-card__heading">
          <div className="goal-card__name-row">
            <h3 className="goal-card__name">{goal.name}</h3>
            {progress.completed && (
              <span className="badge badge--done">
                <PixIcon name="check" size={13} />
                Concluído
              </span>
            )}
          </div>
          <div className="goal-card__meta">
            {goal.deadline ? (
              <span className="meta-chip">
                <PixIcon name="calendar" size={15} />
                Prazo: {formatDateBR(goal.deadline)}
              </span>
            ) : (
              <span className="meta-chip meta-chip--muted">Sem prazo definido</span>
            )}
          </div>
        </div>
        <DotsMenu
          label={`Opções de ${goal.name}`}
          actions={[
            {
              label: "Guardar dinheiro",
              icon: "circle-plus",
              onSelect: () => openTransactionModal({ goalId: goal.id, type: "saved" }),
            },
            { label: "Editar objetivo", icon: "edit", onSelect: () => openGoalModal(goal.id) },
            {
              label: "Excluir objetivo",
              icon: "trash",
              danger: true,
              onSelect: () =>
                confirm({
                  title: "Excluir objetivo?",
                  message: `“${goal.name}” será excluído. As movimentações continuam no seu histórico, mas deixam de ficar vinculadas a ele.`,
                  confirmLabel: "Excluir objetivo",
                  onConfirm: () => deleteGoal(goal.id),
                }),
            },
          ]}
        />
      </div>

      <div className="goal-card__progress">
        <div className="goal-card__values">
          <strong>{formatBRL(progress.saved)}</strong>
          <span>de {formatBRL(goal.targetAmount)}</span>
        </div>
        <div className="goal-card__bar">
          <ProgressBar value={progress.pct} tone={tone} height={18} label={`Progresso de ${goal.name}`} />
          <span className="goal-card__pct">{pctDisplay}%</span>
        </div>
        <div className="goal-card__remaining">
          {progress.completed ? (
            <span className="goal-card__done-text">
              Meta atingida!{extra > 0.005 ? ` Você guardou ${formatBRL(extra)} além da meta.` : ""}
            </span>
          ) : (
            <>
              Faltam <strong>{formatBRL(progress.remaining)}</strong> para conquistar.
            </>
          )}
        </div>
      </div>

      <div className={["goal-card__sim", progress.completed ? "is-done" : ""].filter(Boolean).join(" ")}>
        <PixIcon name="target-mini" size={24} />
        <span>{simulation.message}</span>
      </div>

      <div className="goal-card__actions">
        <PixelButton
          size="sm"
          variant="primary"
          iconLeft={<PixIcon name="plus" size={15} />}
          onClick={() => openTransactionModal({ goalId: goal.id, type: "saved" })}
        >
          Guardar dinheiro
        </PixelButton>
        <PixelButton
          size="sm"
          variant="secondary"
          iconLeft={<PixIcon name="circle-minus" size={16} />}
          disabled={progress.saved <= 0}
          onClick={() => openTransactionModal({ goalId: goal.id, type: "withdrawal" })}
        >
          Resgatar
        </PixelButton>
        <PixelButton
          size="sm"
          variant="secondary"
          iconLeft={<PixIcon name="edit" size={15} />}
          onClick={() => openGoalModal(goal.id)}
        >
          Editar
        </PixelButton>
      </div>
    </Panel>
  );
}

export function GoalsPage() {
  const { data, openGoalModal } = useApp();

  const list = useMemo(
    () => sortGoalProgress([...computeGoalsProgress(data.goals, data.transactions).values()]),
    [data.goals, data.transactions],
  );
  const activeCount = list.filter((item) => !item.completed).length;
  const completedCount = list.length - activeCount;
  const totalSaved = round2(list.reduce((sum, item) => sum + Math.max(item.saved, 0), 0));

  return (
    <div className="page goals">
      <div className="page-head">
        <div>
          <h2 className="page-head__title">Meus Objetivos</h2>
          <p className="page-head__sub">Transforme seus sonhos em metas e acompanhe cada passo até conquistar.</p>
        </div>
        <PixelButton iconLeft={<PixIcon name="plus" size={18} />} onClick={() => openGoalModal()}>
          Novo objetivo
        </PixelButton>
      </div>

      <div className="goals-summary">
        <Panel className="mini-stat" innerClassName="mini-stat__in">
          <PixIcon name="target-heading" size={42} />
          <div>
            <span className="mini-stat__label">Objetivos ativos</span>
            <strong className="mini-stat__value">{activeCount}</strong>
          </div>
        </Panel>
        <Panel className="mini-stat" innerClassName="mini-stat__in">
          <PixIcon name="star" size={42} />
          <div>
            <span className="mini-stat__label">Concluídos</span>
            <strong className="mini-stat__value">{completedCount}</strong>
          </div>
        </Panel>
        <Panel className="mini-stat" innerClassName="mini-stat__in">
          <PixIcon name="piggy" size={42} />
          <div>
            <span className="mini-stat__label">Guardado nos objetivos</span>
            <strong
              className="mini-stat__value"
              title={formatBRL(totalSaved)}
              style={{ fontSize: valueFontSize(formatBRL(totalSaved), 23, 15) }}
            >
              {formatBRL(totalSaved)}
            </strong>
          </div>
        </Panel>
      </div>

      {list.length > 0 ? (
        <div className="goals-grid">
          {list.map((progress, index) => (
            <GoalCard key={progress.goal.id} progress={progress} index={index} />
          ))}
        </div>
      ) : (
        <Panel className="dash-card" innerClassName="dash-card__in">
          <EmptyBlock
            icon="target-heading"
            title="Nenhum objetivo ainda"
            text="Crie um objetivo com nome, valor e (se quiser) prazo. A gente simula quanto guardar por mês para você conquistar."
            action={
              <PixelButton iconLeft={<PixIcon name="plus" size={16} />} onClick={() => openGoalModal()}>
                Criar meu primeiro objetivo
              </PixelButton>
            }
          />
        </Panel>
      )}
    </div>
  );
}
