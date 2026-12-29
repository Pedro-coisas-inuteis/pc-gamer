import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { CATEGORIES } from "@/lib/categories";
import type { AllocationSlice, MonthPoint } from "@/lib/finance";
import { formatBRL, formatCompact, formatPercent } from "@/lib/format";

const AXIS_TICK = {
  fill: "var(--chart-text)",
  fontFamily: '"Nunito", sans-serif',
  fontWeight: 700,
  fontSize: 13,
};

interface TooltipSeries {
  key: string;
  label: string;
  color: string;
}

function ChartTooltip({
  active,
  payload,
  series,
}: {
  active?: boolean;
  payload?: Array<{ payload?: Record<string, unknown> }>;
  series: TooltipSeries[];
}) {
  if (!active || !payload || payload.length === 0) return null;
  const datum = payload[0]?.payload ?? {};
  return (
    <div className="chart-tip">
      <p className="chart-tip__title">{String(datum.tooltipTitle ?? datum.label ?? "")}</p>
      {series.map((entry) => (
        <div key={entry.key} className="chart-tip__row">
          <span className="chart-tip__dot" style={{ background: entry.color }} />
          <span className="chart-tip__label">{entry.label}</span>
          <strong className="chart-tip__value">{formatBRL(Number(datum[entry.key] ?? 0))}</strong>
        </div>
      ))}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Resumo Financeiro: Guardado x Investido (6 ou 12 meses)
// ---------------------------------------------------------------------------

export function SummaryBarChart({ points }: { points: MonthPoint[] }) {
  const data = points.map((point) => ({
    ...point,
    tooltipTitle: `${point.label}/${point.key.slice(0, 4)} • mês ${Number(point.key.slice(5, 7))}`,
  }));
  const series: TooltipSeries[] = [
    { key: "saved", label: "Guardado", color: "#6cd8a7" },
    { key: "invested", label: "Investido", color: "#8dcaf9" },
  ];

  return (
    <div className="chart-box">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 12, right: 6, left: -10, bottom: 0 }} barGap={5} barCategoryGap="24%">
          <CartesianGrid vertical={false} stroke="var(--chart-grid)" />
          <XAxis
            dataKey="label"
            tickLine={false}
            axisLine={{ stroke: "var(--chart-axis)" }}
            tickMargin={10}
            tick={AXIS_TICK}
            interval={0}
          />
          <YAxis
            tickLine={false}
            axisLine={false}
            tickMargin={6}
            width={52}
            tick={AXIS_TICK}
            tickFormatter={(value) => formatCompact(Number(value))}
          />
          <Tooltip
            cursor={{ fill: "var(--chart-cursor)" }}
            content={(props) => <ChartTooltip active={props.active} payload={props.payload as any} series={series} />}
          />
          <Bar dataKey="saved" name="Guardado" fill="#6cd8a7" radius={[4, 4, 0, 0]} maxBarSize={26} />
          <Bar dataKey="invested" name="Investido" fill="#8dcaf9" radius={[4, 4, 0, 0]} maxBarSize={26} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Desempenho dos Investimentos: total investido acumulado por mês
// ---------------------------------------------------------------------------

export function PerformanceBarChart({ points }: { points: MonthPoint[] }) {
  const data = points.map((point) => ({
    ...point,
    tooltipTitle: `${point.label}/${point.key.slice(0, 4)} • mês ${Number(point.key.slice(5, 7))}`,
  }));
  const series: TooltipSeries[] = [
    { key: "invested", label: "Total investido", color: "#6cd8a7" },
    { key: "investedAdded", label: "Aportes no mês", color: "#8dcaf9" },
  ];

  return (
    <div className="chart-box">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 12, right: 6, left: -10, bottom: 0 }} barCategoryGap="28%">
          <CartesianGrid vertical={false} stroke="var(--chart-grid)" />
          <XAxis
            dataKey="label"
            tickLine={false}
            axisLine={{ stroke: "var(--chart-axis)" }}
            tickMargin={10}
            tick={AXIS_TICK}
            interval={0}
          />
          <YAxis
            tickLine={false}
            axisLine={false}
            tickMargin={6}
            width={52}
            tick={AXIS_TICK}
            tickFormatter={(value) => formatCompact(Number(value))}
          />
          <Tooltip
            cursor={{ fill: "var(--chart-cursor)" }}
            content={(props) => <ChartTooltip active={props.active} payload={props.payload as any} series={series} />}
          />
          <Bar dataKey="invested" name="Total investido" fill="#6cd8a7" radius={[4, 4, 0, 0]} maxBarSize={44} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Alocação da carteira (donut)
// ---------------------------------------------------------------------------

function AllocationTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: Array<{ payload?: AllocationSlice }>;
}) {
  if (!active || !payload || payload.length === 0) return null;
  const slice = payload[0]?.payload;
  if (!slice) return null;
  const info = CATEGORIES[slice.category];
  return (
    <div className="chart-tip">
      <p className="chart-tip__title">{info.label}</p>
      <div className="chart-tip__row">
        <span className="chart-tip__dot" style={{ background: info.color }} />
        <span className="chart-tip__label">{formatPercent(slice.pct)} da carteira</span>
        <strong className="chart-tip__value">{formatBRL(slice.value)}</strong>
      </div>
    </div>
  );
}

export function AllocationDonut({ slices, total }: { slices: AllocationSlice[]; total: number }) {
  return (
    <div className="donut">
      <div className="donut__chart">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={slices}
              dataKey="value"
              nameKey="category"
              cx="50%"
              cy="50%"
              innerRadius="62%"
              outerRadius="96%"
              paddingAngle={3}
              startAngle={90}
              endAngle={-270}
              stroke="none"
            >
              {slices.map((slice) => (
                <Cell key={slice.category} fill={CATEGORIES[slice.category].color} />
              ))}
            </Pie>
            <Tooltip content={(props) => <AllocationTooltip active={props.active} payload={props.payload as any} />} />
          </PieChart>
        </ResponsiveContainer>
        <div className="donut__center" aria-hidden="true">
          <span className="donut__center-label">Total investido</span>
          <strong className="donut__center-value">{formatBRL(total)}</strong>
        </div>
      </div>
      <ul className="donut__legend">
        {slices.map((slice) => {
          const info = CATEGORIES[slice.category];
          return (
            <li key={slice.category} className="donut__legend-item">
              <span className="donut__swatch" style={{ background: info.color }} />
              <span className="donut__legend-name">{info.label}</span>
              <span className="donut__legend-val">{formatBRL(slice.value)}</span>
              <span className="donut__legend-pct">{formatPercent(slice.pct)}</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
