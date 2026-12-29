import { amountToDigits, formatNumber } from "@/lib/format";

export interface MoneyInputProps {
  value: number | null;
  onChange: (value: number | null) => void;
  id?: string;
  placeholder?: string;
  autoFocus?: boolean;
  disabled?: boolean;
  invalid?: boolean;
  ariaDescribedBy?: string;
}

/** Campo de moeda com máscara de centavos (só dígitos, formato pt-BR). */
export function MoneyInput({
  value,
  onChange,
  id,
  placeholder = "0,00",
  autoFocus,
  disabled,
  invalid,
  ariaDescribedBy,
}: MoneyInputProps) {
  const digits = value === null ? "" : amountToDigits(value);
  const display = digits ? formatNumber(Number(digits) / 100) : "";

  return (
    <div className={["money-input", invalid ? "is-invalid" : ""].filter(Boolean).join(" ")}>
      <span className="money-input__prefix" aria-hidden="true">
        R$
      </span>
      <input
        id={id}
        className="money-input__field"
        type="text"
        inputMode="numeric"
        autoComplete="off"
        value={display}
        placeholder={placeholder}
        autoFocus={autoFocus}
        disabled={disabled}
        aria-invalid={invalid || undefined}
        aria-describedby={ariaDescribedBy}
        onChange={(event) => {
          const nextDigits = event.target.value.replace(/\D/g, "").slice(0, 11);
          if (!nextDigits) {
            onChange(null);
            return;
          }
          onChange(Number(nextDigits) / 100);
        }}
      />
    </div>
  );
}
