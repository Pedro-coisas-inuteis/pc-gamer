import { useMemo, useState } from "react";
import { useApp } from "@/app/AppContext";
import { ActivityRow } from "@/components/ActivityRow";
import { EmptyBlock } from "@/components/EmptyBlock";
import { Panel } from "@/components/Panel";
import { PixelButton } from "@/components/PixelButton";
import { PixIcon, type IconName } from "@/components/PixIcon";
import { categoryLabel } from "@/lib/categories";
import { buildActivities, type ActivityItem, type ActivityKind } from "@/lib/finance";
import { formatBRL, valueFontSize } from "@/lib/format";

type Filter = "all" | ActivityKind;

const FILTERS: Array<{ key: Filter; label: string }> = [
  { key: "all", label: "Tudo" },
  { key: "saved", label: "Guardado" },
  { key: "withdrawal", label: "Resgates" },
  { key: "investment", label: "Investimentos" },
];

function MiniStat({ icon, label, value }: { icon: IconName; label: string; value: string }) {
  return (
    <Panel className="mini-stat" innerClassName="mini-stat__in">
      <PixIcon name={icon} size={42} />
      <div>
        <span className="mini-stat__label">{label}</span>
        <strong className="mini-stat__value" title={value} style={{ fontSize: valueFontSize(value, 23, 15) }}>
          {value}
        </strong>
      </div>
    </Panel>
  );
}

export function TransactionsPage() {
  const { data, summary, openTransactionModal, confirm, deleteInvestment, deleteTransaction } = useApp();
  const [filter, setFilter] = useState<Filter>("all");

  const activities = useMemo(
    () => buildActivities(data.transactions, data.investments, data.goals, categoryLabel),
    [data.transactions, data.investments, data.goals],
  );

  const counts: Record<Filter, number> = {
    all: activities.length,
    saved: activities.filter((item) => item.kind === "saved").length,
    withdrawal: activities.filter((item) => item.kind === "withdrawal").length,
    investment: activities.filter((item) => item.kind === "investment").length,
  };
  const filtered = filter === "all" ? activities : activities.filter((item) => item.kind === filter);

  const handleDelete = (item: ActivityItem) => {
    if (item.kind === "investment" && item.investmentId) {
      const investmentId = item.investmentId;
      confirm({
        title: "Excluir investimento?",
        message: `“${item.title}” será removido da sua carteira, dos gráficos e do histórico.`,
        confirmLabel: "Excluir",
        onConfirm: () => deleteInvestment(investmentId),
      });
      return;
    }
    if (item.transactionId) {
      const transactionId = item.transactionId;
      confirm({
        title: "Excluir movimentação?",
        message: `“${item.title}” (${formatBRL(item.amount)}) será excluída. O progresso dos objetivos será recalculado.`,
        confirmLabel: "Excluir",
        onConfirm: () => deleteTransaction(transactionId),
      });
    }
  };

  return (
    <div className="page transactions">
      <div className="page-head">
        <div>
          <h2 className="page-head__title">Transações</h2>
          <p className="page-head__sub">Acompanhe tudo o que você guardou, resgatou e investiu.</p>
        </div>
        <PixelButton iconLeft={<PixIcon name="plus" size={18} />} onClick={() => openTransactionModal()}>
          Nova movimentação
        </PixelButton>
      </div>

      <div className="mini-stats-grid">
        <MiniStat icon="wallet" label="Guardado no total" value={formatBRL(summary.savedTotal)} />
        <MiniStat icon="circle-down" label="Resgates" value={formatBRL(summary.withdrawnTotal)} />
        <MiniStat icon="stocks" label="Investido (custo)" value={formatBRL(summary.investedCost)} />
        <MiniStat icon="piggy" label="Guardado neste mês" value={formatBRL(summary.savedThisMonth)} />
      </div>

      <Panel className="dash-card" innerClassName="dash-card__in">
        <div className="filter-bar">
          <div className="chips" role="tablist" aria-label="Filtrar movimentações">
            {FILTERS.map((item) => (
              <button
                key={item.key}
                type="button"
                role="tab"
                aria-selected={filter === item.key}
                className={["chip", filter === item.key ? "is-active" : ""].filter(Boolean).join(" ")}
                onClick={() => setFilter(item.key)}
              >
                {item.label}
                <span className="chip__count">{counts[item.key]}</span>
              </button>
            ))}
          </div>
        </div>

        {filtered.length > 0 ? (
          <ul className="activity-list activity-list--full">
            {filtered.map((item) => (
              <ActivityRow key={item.id} item={item} onDelete={() => handleDelete(item)} />
            ))}
          </ul>
        ) : (
          <EmptyBlock
            icon="clipboard"
            title={filter === "all" ? "Nenhuma movimentação ainda" : "Nada por aqui ainda"}
            text={
              filter === "all"
                ? "Registre o dinheiro que você guardou ou um investimento para ver seu histórico aqui."
                : "Quando você registrar algo deste tipo, aparece nesta lista."
            }
            action={
              filter === "all" ? (
                <PixelButton size="sm" iconLeft={<PixIcon name="plus" size={15} />} onClick={() => openTransactionModal()}>
                  Nova movimentação
                </PixelButton>
              ) : undefined
            }
          />
        )}
      </Panel>
    </div>
  );
}
