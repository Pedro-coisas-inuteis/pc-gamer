import { useEffect, useState, type FormEvent } from "react";
import avatarImg from "@/assets/avatar.png";
import logoPiggy from "@/assets/logo-piggy.png";
import { useApp } from "@/app/AppContext";
import { MoneyInput } from "@/components/MoneyInput";
import { Panel } from "@/components/Panel";
import { PixelButton } from "@/components/PixelButton";
import { PixIcon } from "@/components/PixIcon";
import { ProgressBar } from "@/components/ProgressBar";
import { formatBRL } from "@/lib/format";

export function SettingsPage() {
  const { user, data, summary, theme, setTheme, updateMonthlyGoal, confirm, signOut } = useApp();
  const currentGoal = data.profile.monthlyGoal ?? 0;

  const [goalInput, setGoalInput] = useState<number | null>(currentGoal > 0 ? currentGoal : null);
  const [savingGoal, setSavingGoal] = useState(false);
  const [goalError, setGoalError] = useState<string | null>(null);
  const [version, setVersion] = useState("");

  useEffect(() => {
    let alive = true;
    window.financas.app
      .getVersion()
      .then((value) => {
        if (alive) setVersion(value);
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    setGoalInput(currentGoal > 0 ? currentGoal : null);
  }, [currentGoal]);

  const normalizedInput = goalInput ?? 0;
  const dirty = Math.abs(normalizedInput - currentGoal) > 0.004;
  const monthlyPct = summary.monthlyGoalPct ?? 0;

  const handleSaveGoal = async (event: FormEvent) => {
    event.preventDefault();
    if (goalInput !== null && goalInput < 0) {
      setGoalError("Informe um valor válido.");
      return;
    }
    setGoalError(null);
    setSavingGoal(true);
    await updateMonthlyGoal(goalInput ?? 0);
    setSavingGoal(false);
  };

  return (
    <div className="page settings">
      <div className="page-head">
        <div>
          <h2 className="page-head__title">Configurações</h2>
          <p className="page-head__sub">Ajuste sua meta mensal, aparência e dados da conta.</p>
        </div>
      </div>

      <div className="settings-grid">
        <Panel className="settings-card" innerClassName="settings-card__in">
          <div className="card-head">
            <div className="card-head__title">
              <PixIcon name="user" size={26} />
              <h2>Perfil</h2>
            </div>
          </div>
          <div className="profile-row">
            <div className="avatar-badge avatar-badge--lg">
              <img src={avatarImg} alt="" draggable={false} />
            </div>
            <div className="profile-row__text">
              <strong className="profile-name">{user.name || "Sem nome"}</strong>
              <span className="profile-email">{user.email}</span>
            </div>
          </div>
          <div className="profile-fields">
            <div className="field">
              <span className="field__label">Nome</span>
              <div className="readonly-box">{user.name || "—"}</div>
            </div>
            <div className="field">
              <span className="field__label">E-mail</span>
              <div className="readonly-box">
                <PixIcon name="mail" size={16} />
                <span>{user.email}</span>
              </div>
            </div>
          </div>
          <p className="form-hint">Seu nome e e-mail vêm da sua conta Finanças+, protegida pela Neon Auth.</p>
        </Panel>

        <Panel className="settings-card" innerClassName="settings-card__in">
          <div className="card-head">
            <div className="card-head__title">
              <PixIcon name="piggy" size={34} />
              <h2>Meta mensal</h2>
            </div>
          </div>
          <p className="settings-text">
            Quanto você pretende guardar por mês? Usamos esse valor para simular seus objetivos e acompanhar seu
            progresso.
          </p>
          <form className="settings-form" onSubmit={handleSaveGoal} noValidate>
            <div className="field">
              <label className="field__label" htmlFor="monthly-goal">
                Pretendo guardar por mês
              </label>
              <MoneyInput
                id="monthly-goal"
                value={goalInput}
                onChange={(value) => {
                  setGoalInput(value);
                  setGoalError(null);
                }}
                invalid={!!goalError}
                ariaDescribedBy="monthly-goal-help"
              />
              {goalError ? (
                <span className="field__error">{goalError}</span>
              ) : (
                <span className="field__help" id="monthly-goal-help">
                  Deixe em branco ou use R$ 0,00 para desativar a meta.
                </span>
              )}
            </div>
            <PixelButton
              type="submit"
              variant="primary"
              loading={savingGoal}
              disabled={!dirty}
              iconLeft={!savingGoal ? <PixIcon name="check" size={16} /> : undefined}
            >
              Salvar meta
            </PixelButton>
          </form>

          {summary.monthlyGoal > 0 ? (
            <div className="month-progress">
              <div className="month-progress__row">
                <span>Progresso deste mês</span>
                <strong>
                  {formatBRL(summary.savedThisMonth)} de {formatBRL(summary.monthlyGoal)}
                </strong>
              </div>
              <ProgressBar
                value={Math.min(monthlyPct, 100)}
                tone={monthlyPct >= 100 ? "gold" : "mint"}
                height={14}
                label="Progresso da meta mensal"
              />
              <span className="month-progress__note">
                {monthlyPct >= 100
                  ? "Meta do mês batida! Muito bem!"
                  : `Faltam ${formatBRL(Math.max(summary.monthlyGoal - Math.max(summary.savedThisMonth, 0), 0))} para bater a meta deste mês.`}
              </span>
            </div>
          ) : (
            <p className="form-hint">Nenhuma meta mensal ativa no momento.</p>
          )}
        </Panel>

        <Panel className="settings-card" innerClassName="settings-card__in">
          <div className="card-head">
            <div className="card-head__title">
              <PixIcon name="sun" size={24} />
              <h2>Aparência</h2>
            </div>
          </div>
          <p className="settings-text">
            Escolha o tema que deixa você mais à vontade para cuidar das suas finanças.
          </p>
          <div className="theme-options" role="radiogroup" aria-label="Tema do aplicativo">
            <button
              type="button"
              role="radio"
              aria-checked={theme === "light"}
              className={["theme-option", theme === "light" ? "is-active" : ""].filter(Boolean).join(" ")}
              onClick={() => setTheme("light")}
            >
              <span className="theme-option__icon theme-option__icon--light">
                <PixIcon name="sun" size={24} />
              </span>
              <span className="theme-option__name">Claro</span>
              <span className="theme-option__hint">Creme e azul-marinho</span>
              {theme === "light" && <PixIcon name="check" size={18} className="theme-option__check" />}
            </button>
            <button
              type="button"
              role="radio"
              aria-checked={theme === "dark"}
              className={["theme-option", theme === "dark" ? "is-active" : ""].filter(Boolean).join(" ")}
              onClick={() => setTheme("dark")}
            >
              <span className="theme-option__icon theme-option__icon--dark">
                <PixIcon name="moon" size={22} />
              </span>
              <span className="theme-option__name">Escuro</span>
              <span className="theme-option__hint">Meia-noite e menta</span>
              {theme === "dark" && <PixIcon name="check" size={18} className="theme-option__check" />}
            </button>
          </div>
        </Panel>

        <Panel className="settings-card" innerClassName="settings-card__in">
          <div className="card-head">
            <div className="card-head__title">
              <PixIcon name="star" size={30} />
              <h2>Sobre o Finanças+</h2>
            </div>
          </div>
          <div className="about-row">
            <img className="about-logo" src={logoPiggy} alt="" draggable={false} />
            <div>
              <p className="settings-text">
                Um organizador pessoal para acompanhar quanto você já juntou, quanto investiu e quanto pretende
                guardar — com objetivos, gráficos e dicas para quem está começando a investir.
              </p>
              <p className="about-version">Versão {version || "1.0.0"} • Organize. Planeje. Conquiste.</p>
            </div>
          </div>
        </Panel>

        <Panel className="settings-card settings-card--wide" innerClassName="settings-card__in settings-card__in--row">
          <div>
            <div className="card-head">
              <div className="card-head__title">
                <PixIcon name="logout" size={24} />
                <h2>Conta</h2>
              </div>
            </div>
            <p className="settings-text">
              Ao sair, você precisará informar seu e-mail e senha para entrar novamente. Seus dados continuam guardados
              na sua conta.
            </p>
          </div>
          <PixelButton
            variant="danger"
            iconLeft={<PixIcon name="logout" size={18} />}
            onClick={() =>
              confirm({
                title: "Sair da conta?",
                message: "Você precisará entrar novamente com seu e-mail e senha.",
                confirmLabel: "Sair da conta",
                onConfirm: signOut,
              })
            }
          >
            Sair da conta
          </PixelButton>
        </Panel>
      </div>
    </div>
  );
}
