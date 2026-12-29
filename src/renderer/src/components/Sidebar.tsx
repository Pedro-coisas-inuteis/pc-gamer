import logoPiggy from "@/assets/logo-piggy.png";
import sidebarChart from "@/assets/sidebar-chart.png";
import { useApp, type PageKey } from "@/app/AppContext";
import { PixIcon, type IconName } from "./PixIcon";

const NAV_ITEMS: Array<{ key: PageKey; label: string; icon: IconName }> = [
  { key: "inicio", label: "Início", icon: "home" },
  { key: "transacoes", label: "Transações", icon: "swap" },
  { key: "objetivos", label: "Objetivos", icon: "target" },
  { key: "investimentos", label: "Investimentos", icon: "bars" },
  { key: "configuracoes", label: "Configurações", icon: "gear" },
];

export function Sidebar() {
  const { page, navigate } = useApp();

  return (
    <aside className="sidebar">
      <div className="sidebar__brand">
        <img className="sidebar__logo" src={logoPiggy} alt="" draggable={false} />
        <span className="sidebar__name">Finanças+</span>
        <span className="sidebar__tagline">Organize. Planeje. Conquiste.</span>
      </div>

      <nav className="sidebar__nav" aria-label="Navegação principal">
        {NAV_ITEMS.map((item) => {
          const active = page === item.key;
          return (
            <button
              key={item.key}
              type="button"
              className={["sidebar__item", active ? "is-active" : ""].filter(Boolean).join(" ")}
              aria-current={active ? "page" : undefined}
              onClick={() => navigate(item.key)}
            >
              <PixIcon name={item.icon} size={24} />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      <div className="sidebar__art" aria-hidden="true">
        <img src={sidebarChart} alt="" draggable={false} />
      </div>
    </aside>
  );
}
