import { useEffect, useRef, useState } from "react";
import avatarImg from "@/assets/avatar.png";
import { useApp, type PageKey } from "@/app/AppContext";
import { displayName } from "@/lib/format";
import { PixIcon } from "./PixIcon";

const SUBTITLES: Record<PageKey, string> = {
  inicio: "Que tal organizar suas finanças hoje?",
  transacoes: "Cada movimentação conta para os seus planos.",
  objetivos: "Transforme seus sonhos em metas.",
  investimentos: "Invista hoje, conquiste amanhã.",
  configuracoes: "Ajuste o Finanças+ do seu jeito.",
};

export function Header() {
  const { user, page, theme, setTheme, navigate, signOut, confirm } = useApp();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const onDown = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) setMenuOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMenuOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [menuOpen]);

  const isDark = theme === "dark";

  return (
    <header className="header">
      <div className="header__hello">
        <div className="avatar-badge">
          <img src={avatarImg} alt="" draggable={false} />
        </div>
        <div className="header__texts">
          <h1 className="header__title">Olá, {displayName(user.name, user.email)}!</h1>
          <p className="header__subtitle">{SUBTITLES[page]}</p>
        </div>
      </div>

      <div className="header__actions">
        <button
          type="button"
          className={["theme-switch", isDark ? "is-dark" : ""].filter(Boolean).join(" ")}
          onClick={() => setTheme(isDark ? "light" : "dark")}
          aria-label={isDark ? "Ativar tema claro" : "Ativar tema escuro"}
          title={isDark ? "Tema claro" : "Tema escuro"}
        >
          <span className="theme-switch__sun">
            <PixIcon name="sun" size={20} />
          </span>
          <span className="theme-switch__moon">
            <PixIcon name="moon" size={18} />
          </span>
          <span className="theme-switch__knob" aria-hidden="true" />
        </button>

        <div className="menu" ref={menuRef}>
          <button
            type="button"
            className="user-btn"
            aria-label="Menu da conta"
            aria-haspopup="menu"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((value) => !value)}
          >
            <PixIcon name="user" size={30} />
          </button>
          {menuOpen && (
            <div className="menu__pop menu__pop--user" role="menu">
              <div className="user-menu__head">
                <strong>{user.name || "Sua conta"}</strong>
                <span>{user.email}</span>
              </div>
              <button
                type="button"
                role="menuitem"
                className="menu__item"
                onClick={() => {
                  setMenuOpen(false);
                  navigate("configuracoes");
                }}
              >
                <PixIcon name="gear" size={18} />
                <span>Configurações</span>
              </button>
              <button
                type="button"
                role="menuitem"
                className="menu__item menu__item--danger"
                onClick={() => {
                  setMenuOpen(false);
                  confirm({
                    title: "Sair da conta?",
                    message: "Você precisará entrar novamente com seu e-mail e senha.",
                    confirmLabel: "Sair da conta",
                    onConfirm: signOut,
                  });
                }}
              >
                <PixIcon name="logout" size={18} />
                <span>Sair da conta</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
