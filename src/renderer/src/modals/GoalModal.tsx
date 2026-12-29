import { useState, type FormEvent } from "react";
import type { GoalIcon } from "@shared/types";
import { useApp } from "@/app/AppContext";
import { Modal } from "@/components/Modal";
import { MoneyInput } from "@/components/MoneyInput";
import { PixelButton } from "@/components/PixelButton";
import { PixIcon } from "@/components/PixIcon";
import { GOAL_ICON_LIST } from "@/lib/categories";
import { computeGoalProgress, simulateGoalValues } from "@/lib/finance";
import { formatBRL, todayISO } from "@/lib/format";

export function GoalModal({ goalId }: { goalId?: string }) {
  const { data, closeModal, saveGoal } = useApp();
  const existing = goalId ? data.goals.find((goal) => goal.id === goalId) : undefined;
  const savedForGoal = existing ? Math.max(computeGoalProgress(existing, data.transactions).saved, 0) : 0;

  const [name, setName] = useState(existing?.name ?? "");
  const [target, setTarget] = useState<number | null>(existing?.targetAmount ?? null);
  const [deadline, setDeadline] = useState(existing?.deadline ?? "");
  const [icon, setIcon] = useState<GoalIcon>(existing?.icon ?? "target");
  const [errors, setErrors] = useState<{ name?: string; target?: string; deadline?: string }>({});
  const [saving, setSaving] = useState(false);

  const today = todayISO();
  const minDeadline = existing?.deadline && existing.deadline < today ? existing.deadline : today;
  const simulation =
    target !== null && target > 0
      ? simulateGoalValues(
          { targetAmount: target, deadline: deadline || null, saved: savedForGoal },
          data.profile.monthlyGoal,
        )
      : null;

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const next: typeof errors = {};
    const trimmed = name.trim();
    if (trimmed.length < 2) next.name = "Dê um nome ao objetivo (pelo menos 2 letras).";
    if (target === null) next.target = "Informe quanto você quer juntar.";
    else if (target <= 0) next.target = "O valor da meta precisa ser maior que zero.";
    if (deadline) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(deadline)) next.deadline = "Informe uma data válida.";
      else if (deadline < today && deadline !== existing?.deadline) next.deadline = "Escolha uma data de hoje em diante.";
    }
    setErrors(next);
    if (Object.keys(next).length) return;

    setSaving(true);
    const ok = await saveGoal(
      { name: trimmed, targetAmount: target as number, icon, deadline: deadline || null },
      existing?.id,
    );
    setSaving(false);
    if (ok) closeModal();
  };

  return (
    <Modal title={existing ? "Editar objetivo" : "Novo objetivo"} onClose={closeModal} width={600}>
      <form className="form" onSubmit={handleSubmit} noValidate>
        <div className="field">
          <label className="field__label" htmlFor="goal-name">
            Nome do objetivo
          </label>
          <input
            id="goal-name"
            className="text-input"
            value={name}
            onChange={(event) => {
              setName(event.target.value);
              setErrors((prev) => ({ ...prev, name: undefined }));
            }}
            placeholder="Ex.: Viagem para a praia, Reserva de emergência..."
            maxLength={60}
            autoFocus
            autoComplete="off"
            aria-invalid={!!errors.name}
          />
          {errors.name && <span className="field__error">{errors.name}</span>}
        </div>

        <div className="form-row">
          <div className="field">
            <label className="field__label" htmlFor="goal-target">
              Quanto quero juntar
            </label>
            <MoneyInput
              id="goal-target"
              value={target}
              onChange={(value) => {
                setTarget(value);
                setErrors((prev) => ({ ...prev, target: undefined }));
              }}
              invalid={!!errors.target}
            />
            {errors.target && <span className="field__error">{errors.target}</span>}
          </div>
          <div className="field">
            <label className="field__label" htmlFor="goal-deadline">
              Prazo (opcional)
            </label>
            <div className="date-row">
              <div className={["date-input", errors.deadline ? "is-invalid" : ""].filter(Boolean).join(" ")}>
                <PixIcon name="calendar" size={18} />
                <input
                  id="goal-deadline"
                  type="date"
                  value={deadline}
                  min={minDeadline}
                  onChange={(event) => {
                    setDeadline(event.target.value);
                    setErrors((prev) => ({ ...prev, deadline: undefined }));
                  }}
                />
              </div>
              {deadline && (
                <button type="button" className="link-clear" onClick={() => setDeadline("")}>
                  Limpar
                </button>
              )}
            </div>
            {errors.deadline ? (
              <span className="field__error">{errors.deadline}</span>
            ) : (
              <span className="field__help">Sem prazo? A simulação usa a sua meta mensal.</span>
            )}
          </div>
        </div>

        <div className="field">
          <span className="field__label">Ícone do objetivo</span>
          <div className="icon-picker" role="radiogroup" aria-label="Ícone do objetivo">
            {GOAL_ICON_LIST.map((item) => (
              <button
                key={item.id}
                type="button"
                role="radio"
                aria-checked={icon === item.id}
                aria-label={item.label}
                title={item.label}
                className={["icon-picker__opt", icon === item.id ? "is-active" : ""].filter(Boolean).join(" ")}
                onClick={() => setIcon(item.id)}
              >
                <PixIcon name={item.icon} size={34} />
              </button>
            ))}
          </div>
        </div>

        {existing && savedForGoal > 0 && (
          <p className="form-note">
            Você já guardou <strong>{formatBRL(savedForGoal)}</strong> neste objetivo. O valor continua contando para a meta.
          </p>
        )}

        <div className="sim-box">
          <PixIcon name="target-mini" size={28} />
          <div>
            <strong className="sim-box__title">Simulação</strong>
            <p>{simulation ? simulation.message : "Informe o valor da meta para ver quanto guardar por mês."}</p>
          </div>
        </div>

        <div className="form-actions">
          <PixelButton variant="secondary" onClick={closeModal} disabled={saving}>
            Cancelar
          </PixelButton>
          <PixelButton
            type="submit"
            variant="primary"
            loading={saving}
            iconLeft={!saving ? <PixIcon name="check" size={16} /> : undefined}
          >
            {existing ? "Salvar alterações" : "Criar objetivo"}
          </PixelButton>
        </div>
      </form>
    </Modal>
  );
}
