// Formatação de valores, datas e textos em português do Brasil.

const brlFormatter = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });

export const MONTHS_PT = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];

export function formatBRL(value: number): string {
  const safe = Number.isFinite(value) ? value : 0;
  return brlFormatter.format(safe).replace(/\u00A0/g, " ");
}

export function formatNumber(value: number, digits = 2): string {
  const safe = Number.isFinite(value) ? value : 0;
  return safe.toLocaleString("pt-BR", { minimumFractionDigits: digits, maximumFractionDigits: digits });
}

export function formatPercent(value: number, digits = 1): string {
  const safe = Number.isFinite(value) ? value : 0;
  return `${formatNumber(safe, digits)}%`;
}

export function formatSignedPercent(value: number, digits = 1): string {
  if (!Number.isFinite(value)) return "0,0%";
  const threshold = 0.5 * Math.pow(10, -digits);
  if (Math.abs(value) < threshold) return `${formatNumber(0, digits)}%`;
  const sign = value > 0 ? "+" : "-";
  return `${sign}${formatNumber(Math.abs(value), digits)}%`;
}

/** Formata números grandes de forma curta para eixos de gráfico (ex.: 1,5k, 2M). */
export function formatCompact(value: number): string {
  const abs = Math.abs(value);
  if (abs >= 1_000_000) {
    const scaled = value / 1_000_000;
    return `${formatNumber(scaled, Number.isInteger(scaled) ? 0 : 1).replace(/,0$/, "")}M`;
  }
  if (abs >= 1_000) {
    const scaled = value / 1_000;
    return `${formatNumber(scaled, Number.isInteger(scaled) ? 0 : 1).replace(/,0$/, "")}k`;
  }
  return formatNumber(Math.round(value), 0);
}

export function formatSignedBRL(value: number): string {
  const abs = formatBRL(Math.abs(value));
  if (value > 0) return `+${abs}`;
  if (value < 0) return `-${abs}`;
  return abs;
}

// ---------------------------------------------------------------------------
// Datas (sempre tratadas como horário local, sem conversões de fuso)
// ---------------------------------------------------------------------------

export function parseISODate(iso: string): Date {
  const [y, m, d] = iso.split("-").map((part) => Number(part));
  return new Date(y || 1970, (m || 1) - 1, d || 1);
}

export function toISODate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function todayISO(): string {
  return toISODate(new Date());
}

export function formatDateBR(iso: string): string {
  const d = parseISODate(iso);
  return `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}/${d.getFullYear()}`;
}

export function formatDateShort(iso: string): string {
  const d = parseISODate(iso);
  return `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}`;
}

export function formatDateLong(iso: string): string {
  const d = parseISODate(iso);
  return d.toLocaleDateString("pt-BR", { day: "2-digit", month: "long", year: "numeric" });
}

export function monthYearLabel(date: Date): string {
  return `${MONTHS_PT[date.getMonth()]}/${date.getFullYear()}`;
}

// ---------------------------------------------------------------------------
// Textos auxiliares
// ---------------------------------------------------------------------------

export function displayName(name: string, email: string): string {
  const trimmed = name.trim();
  if (trimmed) return trimmed.split(/\s+/)[0];
  return email.split("@")[0] || "você";
}

export function plural(count: number, singular: string, pluralForm: string): string {
  return `${count} ${count === 1 ? singular : pluralForm}`;
}

export function normalizeEmail(value: string): string {
  return value.trim().toLowerCase();
}

export function isValidEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value.trim());
}

/** Reduz o tamanho da fonte de valores longos para caberem nos cartões. */
export function valueFontSize(text: string, max = 28, min = 18): number {
  const length = text.length;
  if (length <= 10) return max;
  if (length <= 12) return max - 3;
  if (length <= 14) return max - 6;
  if (length <= 16) return Math.max(min, max - 9);
  return min;
}

/** Converte apenas os dígitos digitados em centavos (ex.: "123456" -> 1234.56). */
export function digitsToAmount(digits: string): number | null {
  if (!digits) return null;
  const cents = Number(digits.replace(/\D/g, ""));
  if (!Number.isFinite(cents)) return null;
  return cents / 100;
}

export function amountToDigits(amount: number): string {
  if (!Number.isFinite(amount)) return "";
  return String(Math.round(amount * 100));
}
