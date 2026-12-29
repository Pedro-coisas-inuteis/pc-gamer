import { useState, type FormEvent } from "react";
import type { InvestmentCategory } from "@shared/types";
import { useApp } from "@/app/AppContext";
import { Modal } from "@/components/Modal";
import { MoneyInput } from "@/components/MoneyInput";
import { PixelButton } from "@/components/PixelButton";
import { PixIcon } from "@/components/PixIcon";
import { CATEGORIES, CATEGORY_LIST } from "@/lib/categories";
import { formatBRL, formatSignedPercent, todayISO } from "@/lib/format";

export function InvestmentModal({ investmentId }: { investmentId?: string }) {
  const { data, closeModal, saveInvestment } = useApp();
  const existing = investmentId ? data.investments.find((item) => item.id === investmentId) : undefined;

  const [name, setName] = useState(existing?.name ?? "");
  const [category, setCategory] = useState<InvestmentCategory>(existing?.category ?? "renda_fixa");
  const [invested, setInvested] = useState<number | null>(existing?.amountInvested ?? null);
  const [current, setCurrent] = useState<number | null>(existing ? existing.currentValue : null);
  const [date, setDate] = useState(existing?.investedOn ?? todayISO());
  const [errors, setErrors] = useState<{ name?: string; invested?: string; current?: string; date?: string }>({});
  const [saving, setSaving] = useState(false);

  const today = todayISO();
  const info = CATEGORIES[category];
  const effectiveCurrent = current !== null ? current : invested;
  const gain = invested !== null && effectiveCurrent !== null ? effectiveCurrent - invested : null;
  const gainPct = invested !== null && invested > 0 && gain !== null ? (gain / invested) * 100 : null;

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const next: typeof errors = {};
    const trimmed = name.trim();
    if (trimmed.length < 2) next.name = "Dê um nome ao investimento (pelo menos 2 letras).";
    if (invested === null) next.invested = "Informe quanto você investiu.";
    else if (invested <= 0) next.invested = "O valor investido precisa ser maior que zero.";
    if (current !== null && current < 0) next.current = "O valor atual não pode ser negativo.";
    if (!date) next.date = "Informe a data.";
    else if (date > today) next.date = "A data não pode estar no futuro.";
    setErrors(next);
    if (Object.keys(next).length) return;

    const amount = invested as number;
    setSaving(true);
    const ok = await saveInvestment(
      {
        name: trimmed,
        category,
        amountInvested: amount,
        currentValue: current !== null ? current : amount,
        investedOn: date,
      },
      existing?.id,
    );
    setSaving(false);
    if (ok) closeModal();
  };

  return (
    <Modal title={existing ? "Editar investimento" : "Novo investimento"} onClose={closeModal} width={600}>
      <form className="form" onSubmit={handleSubmit} noValidate>
        <div className="form-row">
          <div className="field">
            <label className="field__label" htmlFor="inv-name">
              Nome do investimento
            </label>
            <input
              id="inv-name"
              className="text-input"
              value={name}
              onChange={(event) => {
                setName(event.target.value);
                setErrors((prev) => ({ ...prev, name: undefined }));
              }}
              placeholder="Ex.: Tesouro Selic 2029, CDB do banco..."
              maxLength={60}
              autoFocus
              autoComplete="off"
              aria-invalid={!!errors.name}
            />
            {errors.name && <span className="field__error">{errors.name}</span>}
          </div>
          <div className="field">
            <label className="field__label" htmlFor="inv-category">
              Categoria
            </label>
            <div className="select-wrap">
              <select
                id="inv-category"
                className="select-input"
                value={category}
                onChange={(event) => setCategory(event.target.value as InvestmentCategory)}
              >
                {CATEGORY_LIST.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.label}
                  </option>
                ))}
              </select>
              <PixIcon name="chevron-down" size={16} />
            </div>
          </div>
        </div>

        <div className="inv-cat-info">
          <span className="inv-cat-info__icon" style={{ background: `${info.color}30` }}>
            <PixIcon name={info.icon} size={34} />
          </span>
          <div>
            <strong>{info.label}</strong>
            <p>{info.description}</p>
            <span>Exemplos: {info.examples}</span>
          </div>
        </div>

        <div className="form-row">
          <div className="field">
            <label className="field__label" htmlFor="inv-invested">
              Valor investido
            </label>
            <MoneyInput
              id="inv-invested"
              value={invested}
              onChange={(value) => {
                setInvested(value);
                setErrors((prev) => ({ ...prev, invested: undefined }));
              }}
              invalid={!!errors.invested}
            />
            {errors.invested && <span className="field__error">{errors.invested}</span>}
          </div>
          <div className="field">
            <label className="field__label" htmlFor="inv-current">
              Valor atual (hoje)
            </label>
            <MoneyInput
              id="inv-current"
              value={current}
              onChange={(value) => {
                setCurrent(value);
                setErrors((prev) => ({ ...prev, current: undefined }));
              }}
              invalid={!!errors.current}
              ariaDescribedBy="inv-current-help"
            />
            {errors.current ? (
              <span className="field__error">{errors.current}</span>
            ) : (
              <span className="field__help" id="inv-current-help">
                Deixe em branco para usar o mesmo valor investido.
              </span>
            )}
          </div>
        </div>

        <div className="field">
          <label className="field__label" htmlFor="inv-date">
            Data do investimento
          </label>
          <div className={["date-input", "date-input--short", errors.date ? "is-invalid" : ""].filter(Boolean).join(" ")}>
            <PixIcon name="calendar" size={18} />
            <input
              id="inv-date"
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

        <div className="sim-box">
          <PixIcon name={info.icon} size={30} />
          <div>
            <strong className="sim-box__title">Como está seu investimento</strong>
            <p>
              {gain === null
                ? "Informe o valor investido para ver a variação."
                : Math.abs(gain) < 0.005
                  ? "O valor atual está igual ao valor investido: sem ganho nem perda por enquanto."
                  : `${gain > 0 ? "Ganho" : "Perda"} de ${formatBRL(Math.abs(gain))} (${formatSignedPercent(gainPct ?? 0, 2)}) em relação ao valor investido.`}
            </p>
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
            {existing ? "Salvar alterações" : "Adicionar investimento"}
          </PixelButton>
        </div>
      </form>
    </Modal>
  );
}
