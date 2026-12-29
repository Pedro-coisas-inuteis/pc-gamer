import { CATEGORIES } from "@/lib/categories";
import type { ActivityItem, ActivityKind } from "@/lib/finance";
import { formatBRL, formatDateBR } from "@/lib/format";
import type { InvestmentCategory } from "@shared/types";
import { PixIcon } from "./PixIcon";

export function ActivityIcon({
  kind,
  category,
  size = 38,
}: {
  kind: ActivityKind;
  category: InvestmentCategory | null;
  size?: number;
}) {
  if (kind === "saved") return <PixIcon name="circle-plus" size={size} />;
  if (kind === "withdrawal") return <PixIcon name="circle-minus" size={size} />;
  const info = category ? CATEGORIES[category] : CATEGORIES.outros;
  return (
    <span className="activity-row__cat" style={{ background: `${info.color}2e`, width: size, height: size }}>
      <PixIcon name={info.icon} size={Math.round(size * 0.8)} />
    </span>
  );
}

export function ActivityRow({ item, onDelete }: { item: ActivityItem; onDelete?: () => void }) {
  const isSaved = item.kind === "saved";
  const isInvestment = item.kind === "investment";
  const amountClass = isSaved ? "is-positive" : isInvestment ? "is-invested" : "is-negative";
  const amountText = isSaved
    ? `+${formatBRL(item.amount)}`
    : isInvestment
      ? formatBRL(item.amount)
      : `-${formatBRL(item.amount)}`;

  return (
    <li className="activity-row">
      <ActivityIcon kind={item.kind} category={item.category} />
      <div className="activity-row__text">
        <span className="activity-row__title">{item.title}</span>
        <span className="activity-row__sub">
          {formatDateBR(item.date)} • {item.label}
          {item.detail ? ` • ${item.detail}` : ""}
        </span>
      </div>
      <span className={`activity-row__amount ${amountClass}`}>{amountText}</span>
      {onDelete && (
        <button
          type="button"
          className="icon-btn icon-btn--plain activity-row__del"
          onClick={onDelete}
          aria-label={`Excluir ${item.title}`}
          title="Excluir"
        >
          <PixIcon name="trash" size={18} />
        </button>
      )}
    </li>
  );
}
