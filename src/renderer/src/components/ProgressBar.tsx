export interface ProgressBarProps {
  /** Percentual de 0 a 100. */
  value: number;
  tone?: "mint" | "blue" | "gold";
  height?: number;
  label?: string;
}

export function ProgressBar({ value, tone = "mint", height = 14, label }: ProgressBarProps) {
  const pct = Math.max(0, Math.min(100, Number.isFinite(value) ? value : 0));
  return (
    <div
      className={`progress progress--${tone}`}
      style={{ height }}
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(pct)}
      aria-label={label}
    >
      <div className="progress__fill" style={{ width: `${pct}%` }} />
    </div>
  );
}
