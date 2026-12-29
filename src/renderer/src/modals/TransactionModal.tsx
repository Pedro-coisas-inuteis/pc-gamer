import { useMemo, useState, type FormEvent } from "react";
import type { TransactionType } from "@shared/types";
import { useApp } from "@/app/AppContext";
import { Modal } from "@/components/Modal";
import { MoneyInput } from "@/components/MoneyInput";
import { PixelButton } from "@/components/PixelButton";
import { PixIcon } from "@/components/PixIcon";
import { computeGoalsProgress, sortGoalProgress } from "@/lib/finance";
import { formatBRL, todayISO } from "@/lib/format";

const QUICK_AMOUNTS = [50, 100, 200, 500];

export function TransactionModal({
  presetGoalId,
  presetType = "saved",
}: {
  presetGoalId?: string | null;
  presetType?: TransactionType;
}) {
  const { data, closeModal, saveTransaction } = useApp();
  const goalProgress = useMemo(
    () => sortGoalProgress([...computeGoalsProgress(data.goals, data.transactions).values()]),
    [data.goals, data.transactions],
  );

  const [type, setType] = useState<TransactionType>(presetType);
  const [amount, setAmount] = useState<number | null>(null);
  const [goalId, setGoalId] = useState<string>(() => {
    if (presetGoalId === null) return "";
    if (typeof presetGoalId === "string") {
      return goalProgress.some((item) => item.goal.id === presetGoalId) ? presetGoalId : "";
    }
    return goalProgress[0]?.goal.id ?? "";
  });
  const [description, setDescription] = useState("");
  const [date, setDate] = useState(todayISO());
  const [errors, setErrors] = useState<{ amount?: string; date?: string; description?: string }>({});
  const [saving, setSaving] = useState(false);

  const selected = goalId ? goalProgress.find((item) => item.goal.id === goalId) : undefined;
  const today = todayISO();

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const next: typeof errors = {};
    if (amount === null) next.amount = "Informe o valor da movimentação.";
    else if (amount <= 0) next.amount = "O valor precisa ser maior que zero.";
    else if (type === "withdrawal" && selected && amount > selected.saved) {
      next.amount = `Você tem ${formatBRL(Math.max(selected.saved, 0))} guardado em “${selected.goal.name}”. O resgate não pode ser maior que isso.`;
    }
    if (!date) next.date = "Informe a data.";
    else if (date > today) next.date = "A data não pode estar no futuro.";
    if (description.length > 80) next.description = "Use no máximo 80 caracteres.";
    setErrors(next);
    if (Object.keys(next).length) return;

    setSaving(true);
    const created = await saveTransaction({
      type,
      amount: amount as number,
      description: description.trim(),
      goalId: goalId || null,
      occurredOn: date,
    });
    setSaving(false);
    if (created) closeModal();
  };

  const isSaved = type === "saved";

  return (
    <Modal title="Nova movimentação" onClose={closeModal} width={560}>
      <form className="form" onSubmit={handleSubmit} noValidate>
        <div className="segmented" role="radiogroup" aria-label="Tipo de movimentação">
          <button
            type="button"
            role="radio"
            aria-checked={isSaved}
            className={["segmented__opt", isSaved ? "is-active is-saved" : ""].filter(Boolean).join(" ")}
            onClick={() => {
              setType("saved");
              setErrors((prev) => ({ ...prev, amount: undefined }));
            }}
          >
            <PixIcon name="circle-plus" size={20} />
            <span>Guardar dinheiro</span>
          </button>
          <button
            type="button"
            role="radio"
            aria-checked={!isSaved}
            className={["segmented__opt", !isSaved ? "is-active is-withdrawn" : ""].filter(Boolean).join(" ")}
            onClick={() => {
              setType("withdrawal");
              setErrors((prev) => ({ ...prev, amount: undefined }));
            }}
          >
            <PixIcon name="circle-minus" size={20} />
            <span>Resgatar dinheiro</span>
          </button>
        </div>

        <div className="field">
          <label className="field__label" htmlFor="tx-amount">
            {isSaved ? "Quanto você vai guardar?" : "Quanto você vai resgatar?"}
          </label>
          <MoneyInput
            id="tx-amount"
            value={amount}
            onChange={(value) => {
              setAmount(value);
              setErrors((prev) => ({ ...prev, amount: undefined }));
            }}
            invalid={!!errors.amount}
            autoFocus
          />
          {errors.amount && <span className="field__error">{errors.amount}</span>}
          <div className="quick-amounts">
            <span>Valores rápidos:</span>
            {QUICK_AMOUNTS.map((quick) => (
              <button
                key={quick}
                type="button"
                className="quick-chip"
                onClick={() => {
                  setAmount(quick);
                  setErrors((prev) => ({ ...prev, amount: undefined }));
                }}
              >
                {formatBRL(quick)}
              </button>
            ))}
          </div>
        </div>

        <div className="field">
          <label className="field__label" htmlFor="tx-goal">
            {isSaved ? "Guardar para qual objetivo? (opcional)" : "Resgatar de qual objetivo? (opcional)"}
          </label>
          <div className="select-wrap">
            <select
              id="tx-goal"
              className="select-input"
              value={goalId}
              onChange={(event) => {
                setGoalId(event.target.value);
                setErrors((prev) => ({ ...prev, amount: undefined }));
              }}
            >
              <option value="">Sem objetivo</option>
              {goalProgress.map((item) => (
                <option key={item.goal.id} value={item.goal.id}>
                  {item.goal.name}
                  {item.completed ? " (concluído)" : ""}
                </option>
              ))}
            </select>
            <PixIcon name="chevron-down" size={16} />
          </div>
          {selected ? (
            <span className="field__help">
              {isSaved
                ? selected.completed
                  ? "Este objetivo já foi concluído — você pode continuar guardando se quiser."
                  : `Guardado atual: ${formatBRL(Math.max(selected.saved, 0))}. Faltam ${formatBRL(selected.remaining)} para concluir.`
                : `Disponível para resgate: ${formatBRL(Math.max(selected.saved, 0))}.`}
            </span>
          ) : (
            <span className="field__help">
              {goalProgress.length === 0
                ? "Você ainda não tem objetivos. Crie um na aba Objetivos para vincular suas movimentações."
                : "Sem objetivo, a movimentação entra apenas no seu saldo guardado geral."}
            </span>
          )}
        </div>

        <div className="form-row">
          <div className="field">
            <label className="field__label" htmlFor="tx-desc">
              Descrição (opcional)
            </label>
            <input
              id="tx-desc"
              className="text-input"
              value={description}
              onChange={(event) => {
                setDescription(event.target.value);
                setErrors((prev) => ({ ...prev, description: undefined }));
              }}
              placeholder={isSaved ? "Ex.: Guardei parte do salário" : "Ex.: Usei na viagem"}
              maxLength={80}
              autoComplete="off"
              aria-invalid={!!errors.description}
            />
            {errors.description && <span className="field__error">{errors.description}</span>}
          </div>
          <div className="field">
            <label className="field__label" htmlFor="tx-date">
              Data
            </label>
            <div className={["date-input", errors.date ? "is-invalid" : ""].filter(Boolean).join(" ")}>
              <PixIcon name="calendar" size={18} />
              <input
                id="tx-date"
                type="date"
                value={date}
                max={today}
                onChange={(event) => {
                  setDate(event.target.value);
                  setErrors((prev) => ({ ...prev, date: undefined }));
                }}
              />
            </div>
            {errors.date && <span className="field__error">{errors.date}</span>}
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
            iconLeft={!saving ? <PixIcon name={isSaved ? "circle-plus" : "circle-minus"} size={18} /> : undefined}
          >
            {isSaved ? "Guardar dinheiro" : "Resgatar dinheiro"}
          </PixelButton>
        </div>
      </form>
    </Modal>
  );
}
