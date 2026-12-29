import {
  useEffect,
  useRef,
  useState,
  type ClipboardEvent,
  type FormEvent,
  type KeyboardEvent,
} from "react";
import type { User } from "@shared/types";
import loginLogo from "@/assets/login-logo.png";
import loginScene from "@/assets/login-scene.png";
import { PixIcon } from "@/components/PixIcon";
import { PixelButton } from "@/components/PixelButton";
import { isValidEmail, normalizeEmail } from "@/lib/format";

type Step = "login" | "signup" | "verify" | "forgot" | "reset";
type BannerTone = "error" | "success" | "info";

interface AuthPageProps {
  notice: string | null;
  onNoticeConsumed: () => void;
  onAuthenticated: (user: User) => void;
}

const EMPTY_CODE = ["", "", "", "", "", ""];

function PixelClouds() {
  return (
    <svg className="auth__clouds" viewBox="0 0 600 220" aria-hidden="true" preserveAspectRatio="xMidYMin meet">
      <g fill="#9ea5c6">
        <rect x="34" y="64" width="148" height="26" />
        <rect x="50" y="46" width="112" height="20" />
        <rect x="68" y="30" width="64" height="18" />
        <rect x="86" y="20" width="26" height="12" />
        <rect x="420" y="44" width="130" height="24" />
        <rect x="436" y="28" width="86" height="18" />
        <rect x="452" y="16" width="42" height="14" />
        <rect x="470" y="8" width="14" height="10" />
      </g>
      <g fill="#7d84a8">
        <rect x="34" y="84" width="148" height="6" />
        <rect x="420" y="62" width="130" height="6" />
      </g>
      <g fill="#c9cdea" opacity="0.8">
        <rect x="210" y="42" width="6" height="6" />
        <rect x="360" y="96" width="4" height="4" />
        <rect x="300" y="22" width="4" height="4" />
        <rect x="118" y="118" width="4" height="4" />
        <rect x="540" y="110" width="6" height="6" />
      </g>
    </svg>
  );
}

export function AuthPage({ notice, onNoticeConsumed, onAuthenticated }: AuthPageProps) {
  const [step, setStep] = useState<Step>("login");
  const [banner, setBanner] = useState<{ tone: BannerTone; text: string } | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [showPass, setShowPass] = useState(false);
  const [cooldown, setCooldown] = useState(0);

  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");

  const [signupName, setSignupName] = useState("");
  const [signupEmail, setSignupEmail] = useState("");
  const [signupPassword, setSignupPassword] = useState("");
  const [signupConfirm, setSignupConfirm] = useState("");

  const [forgotEmail, setForgotEmail] = useState("");
  const [pendingEmail, setPendingEmail] = useState("");
  const [pendingPassword, setPendingPassword] = useState("");
  const [code, setCode] = useState<string[]>(EMPTY_CODE);
  const [resetPassword, setResetPassword] = useState("");
  const [resetConfirm, setResetConfirm] = useState("");

  const codeRefs = useRef<Array<HTMLInputElement | null>>([]);

  useEffect(() => {
    if (!notice) return;
    setBanner({ tone: "info", text: notice });
    onNoticeConsumed();
  }, [notice, onNoticeConsumed]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = window.setTimeout(() => setCooldown((value) => (value <= 1 ? 0 : value - 1)), 1000);
    return () => window.clearTimeout(timer);
  }, [cooldown]);

  useEffect(() => {
    if (step !== "verify" && step !== "reset") return;
    const timer = window.setTimeout(() => codeRefs.current[0]?.focus(), 80);
    return () => window.clearTimeout(timer);
  }, [step]);

  const go = (next: Step, message?: { tone: BannerTone; text: string } | null) => {
    setStep(next);
    setFieldErrors({});
    setShowPass(false);
    setCode(EMPTY_CODE);
    setBanner(message ?? null);
  };

  const clearFieldError = (key: string) => {
    setFieldErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  // -------------------------------------------------------------------------
  // Ações
  // -------------------------------------------------------------------------

  const handleLogin = async (event: FormEvent) => {
    event.preventDefault();
    const errors: Record<string, string> = {};
    const mail = normalizeEmail(loginEmail);
    if (!mail) errors.loginEmail = "Informe seu e-mail.";
    else if (!isValidEmail(mail)) errors.loginEmail = "Informe um e-mail válido.";
    if (!loginPassword) errors.loginPassword = "Informe sua senha.";
    setFieldErrors(errors);
    if (Object.keys(errors).length) return;

    setBusy(true);
    setBanner(null);
    const res = await window.financas.auth.signIn({ email: mail, password: loginPassword });
    setBusy(false);

    if (!res.ok) {
      if (res.code === "EMAIL_NOT_VERIFIED") {
        setPendingEmail(mail);
        setPendingPassword(loginPassword);
        go("verify", { tone: "info", text: res.error });
        setCooldown(30);
        return;
      }
      setBanner({ tone: "error", text: res.error });
      return;
    }

    const outcome = res.data;
    if (outcome.status === "authenticated") {
      onAuthenticated(outcome.user);
      return;
    }
    if (outcome.status === "verification_required") {
      setPendingEmail(outcome.email || mail);
      setPendingPassword(loginPassword);
      go("verify", { tone: "info", text: "Confirme seu e-mail para entrar. Enviamos um código para você." });
      setCooldown(30);
      return;
    }
    setBanner({ tone: "error", text: "Não foi possível iniciar sua sessão. Tente novamente." });
  };

  const handleSignup = async (event: FormEvent) => {
    event.preventDefault();
    const errors: Record<string, string> = {};
    const trimmedName = signupName.trim();
    const mail = normalizeEmail(signupEmail);
    if (trimmedName.length < 2) errors.signupName = "Informe seu nome.";
    if (!mail) errors.signupEmail = "Informe seu e-mail.";
    else if (!isValidEmail(mail)) errors.signupEmail = "Informe um e-mail válido.";
    if (signupPassword.length < 8) errors.signupPassword = "A senha precisa ter pelo menos 8 caracteres.";
    if (signupConfirm !== signupPassword) errors.signupConfirm = "As senhas não são iguais.";
    setFieldErrors(errors);
    if (Object.keys(errors).length) return;

    setBusy(true);
    setBanner(null);
    const res = await window.financas.auth.signUp({ name: trimmedName, email: mail, password: signupPassword });
    setBusy(false);

    if (!res.ok) {
      setBanner({ tone: "error", text: res.error });
      return;
    }
    const outcome = res.data;
    if (outcome.status === "authenticated") {
      onAuthenticated(outcome.user);
      return;
    }
    setPendingEmail(mail);
    setPendingPassword(signupPassword);
    go("verify", { tone: "success", text: "Conta criada! Enviamos um código de 6 dígitos para o seu e-mail." });
    setCooldown(45);
  };

  const fillCodeFrom = (start: number, digits: string) => {
    const next = [...code];
    let pos = start;
    for (const digit of digits) {
      if (pos > 5) break;
      next[pos] = digit;
      pos += 1;
    }
    setCode(next);
    codeRefs.current[Math.min(pos, 5)]?.focus();
  };

  const handleCodeChange = (index: number, raw: string) => {
    const digits = raw.replace(/\D/g, "");
    if (!digits) {
      const next = [...code];
      next[index] = "";
      setCode(next);
      return;
    }
    if (digits.length > 1) {
      fillCodeFrom(index, digits);
      return;
    }
    const next = [...code];
    next[index] = digits.slice(-1);
    setCode(next);
    if (index < 5) codeRefs.current[index + 1]?.focus();
  };

  const handleCodeKeyDown = (index: number, event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Backspace") {
      if (code[index]) {
        const next = [...code];
        next[index] = "";
        setCode(next);
      } else if (index > 0) {
        event.preventDefault();
        const next = [...code];
        next[index - 1] = "";
        setCode(next);
        codeRefs.current[index - 1]?.focus();
      }
    } else if (event.key === "ArrowLeft" && index > 0) {
      event.preventDefault();
      codeRefs.current[index - 1]?.focus();
    } else if (event.key === "ArrowRight" && index < 5) {
      event.preventDefault();
      codeRefs.current[index + 1]?.focus();
    }
  };

  const handleCodePaste = (index: number, event: ClipboardEvent<HTMLInputElement>) => {
    const text = event.clipboardData.getData("text").replace(/\D/g, "");
    if (!text) return;
    event.preventDefault();
    fillCodeFrom(index, text);
  };

  const handleVerify = async (event?: FormEvent) => {
    event?.preventDefault();
    const codeStr = code.join("");
    if (codeStr.length !== 6) {
      setBanner({ tone: "error", text: "Digite os 6 dígitos do código." });
      return;
    }
    setBusy(true);
    setBanner(null);
    const res = await window.financas.auth.verifyEmail({ email: pendingEmail, code: codeStr });
    if (!res.ok) {
      setBusy(false);
      setBanner({ tone: "error", text: res.error });
      setCode(EMPTY_CODE);
      window.setTimeout(() => codeRefs.current[0]?.focus(), 30);
      return;
    }

    const outcome = res.data;
    if (outcome.status === "authenticated") {
      setBusy(false);
      onAuthenticated(outcome.user);
      return;
    }

    // E-mail confirmado, mas sem sessão: tenta entrar com a senha guardada.
    if (pendingPassword) {
      const sign = await window.financas.auth.signIn({ email: pendingEmail, password: pendingPassword });
      if (sign.ok && sign.data.status === "authenticated") {
        setBusy(false);
        onAuthenticated(sign.data.user);
        return;
      }
    }
    setBusy(false);
    setLoginEmail(pendingEmail);
    setLoginPassword("");
    go("login", { tone: "success", text: "E-mail confirmado! Agora entre com a sua senha." });
  };

  const handleResend = async () => {
    if (cooldown > 0 || busy) return;
    setBusy(true);
    const res =
      step === "reset"
        ? await window.financas.auth.requestPasswordReset({ email: pendingEmail })
        : await window.financas.auth.resendVerification({ email: pendingEmail });
    setBusy(false);
    if (!res.ok) {
      setBanner({ tone: "error", text: res.error });
      return;
    }
    setBanner({ tone: "success", text: "Código reenviado! Confira sua caixa de entrada e a pasta de spam." });
    setCooldown(45);
  };

  const handleForgot = async (event: FormEvent) => {
    event.preventDefault();
    const mail = normalizeEmail(forgotEmail);
    if (!mail) {
      setFieldErrors({ forgotEmail: "Informe seu e-mail." });
      return;
    }
    if (!isValidEmail(mail)) {
      setFieldErrors({ forgotEmail: "Informe um e-mail válido." });
      return;
    }
    setFieldErrors({});
    setBusy(true);
    setBanner(null);
    const res = await window.financas.auth.requestPasswordReset({ email: mail });
    setBusy(false);
    if (!res.ok) {
      setBanner({ tone: "error", text: res.error });
      return;
    }
    setPendingEmail(mail);
    setResetPassword("");
    setResetConfirm("");
    go("reset", {
      tone: "success",
      text: "Enviamos um código de recuperação para o seu e-mail. Confira também a pasta de spam.",
    });
    setCooldown(45);
  };

  const handleReset = async (event: FormEvent) => {
    event.preventDefault();
    const errors: Record<string, string> = {};
    const codeStr = code.join("");
    if (codeStr.length !== 6) errors.resetCode = "Digite os 6 dígitos do código.";
    if (resetPassword.length < 8) errors.resetPassword = "A nova senha precisa ter pelo menos 8 caracteres.";
    if (resetConfirm !== resetPassword) errors.resetConfirm = "As senhas não são iguais.";
    setFieldErrors(errors);
    if (Object.keys(errors).length) return;

    setBusy(true);
    setBanner(null);
    const res = await window.financas.auth.resetPassword({
      email: pendingEmail,
      code: codeStr,
      password: resetPassword,
    });
    setBusy(false);
    if (!res.ok) {
      setBanner({ tone: "error", text: res.error });
      return;
    }
    setLoginEmail(pendingEmail);
    setLoginPassword("");
    go("login", { tone: "success", text: "Senha alterada com sucesso! Entre com a sua nova senha." });
  };

  // -------------------------------------------------------------------------
  // Blocos de interface reutilizados
  // -------------------------------------------------------------------------

  const bannerNode = banner ? (
    <div
      className={`auth-banner auth-banner--${banner.tone}`}
      role={banner.tone === "error" ? "alert" : "status"}
    >
      {banner.tone === "success" ? (
        <PixIcon name="check" size={15} />
      ) : banner.tone === "error" ? (
        <PixIcon name="close" size={13} />
      ) : (
        <PixIcon name="bulb-small" size={20} />
      )}
      <span>{banner.text}</span>
    </div>
  ) : null;

  const otpBoxes = (
    <div className="otp" role="group" aria-label="Código de verificação">
      {code.map((digit, index) => (
        <input
          key={index}
          ref={(element) => {
            codeRefs.current[index] = element;
          }}
          className="otp__input"
          type="text"
          inputMode="numeric"
          pattern="[0-9]*"
          autoComplete={index === 0 ? "one-time-code" : "off"}
          maxLength={1}
          value={digit}
          aria-label={`Dígito ${index + 1} de 6`}
          onChange={(event) => handleCodeChange(index, event.target.value)}
          onKeyDown={(event) => handleCodeKeyDown(index, event)}
          onPaste={(event) => handleCodePaste(index, event)}
          onFocus={(event) => event.currentTarget.select()}
        />
      ))}
    </div>
  );

  const passwordField = (
    key: string,
    value: string,
    onChange: (value: string) => void,
    placeholder: string,
    autoComplete: string,
  ) => (
    <div className="auth-field-wrap">
      <div className={["auth-field", fieldErrors[key] ? "is-invalid" : ""].filter(Boolean).join(" ")}>
        <span className="auth-field__icon">
          <PixIcon name="lock" size={22} />
        </span>
        <input
          type={showPass ? "text" : "password"}
          value={value}
          onChange={(event) => {
            onChange(event.target.value);
            clearFieldError(key);
          }}
          placeholder={placeholder}
          aria-label={placeholder}
          autoComplete={autoComplete}
          aria-invalid={!!fieldErrors[key]}
        />
        <button
          type="button"
          className="auth-field__eye"
          onClick={() => setShowPass((prev) => !prev)}
          aria-label={showPass ? "Ocultar senha" : "Mostrar senha"}
          tabIndex={-1}
        >
          <PixIcon name={showPass ? "eye-closed" : "eye"} size={22} />
        </button>
      </div>
      {fieldErrors[key] && <span className="auth-field__error">{fieldErrors[key]}</span>}
    </div>
  );

  return (
    <div className="auth">
      <div className="auth__scene" aria-hidden="true">
        <img src={loginScene} alt="" draggable={false} />
      </div>

      <div className="auth__side">
        <PixelClouds />
        <div className="auth-card pix-frame">
          <div className="auth-card__in pix-frame__in">
            <div className="auth-card__brand" role="img" aria-label="Finanças+ — Organize. Planeje. Conquiste.">
              <img src={loginLogo} alt="" draggable={false} />
              <div className="auth-card__brand-text" aria-hidden="true">
                <span className="auth-card__brand-name">Finanças+</span>
                <span className="auth-card__brand-tagline">Organize. Planeje. Conquiste.</span>
              </div>
            </div>
            <div className="auth-card__divider" aria-hidden="true" />

            {step === "login" && (
              <>
                <div className="auth-card__head">
                  <h2>Bem-vindo de volta!</h2>
                  <p>Acesse sua conta para continuar</p>
                </div>
                {bannerNode}
                <form className="auth-form" onSubmit={handleLogin} noValidate>
                  <div className="auth-field-wrap">
                    <div className={["auth-field", fieldErrors.loginEmail ? "is-invalid" : ""].filter(Boolean).join(" ")}>
                      <span className="auth-field__icon">
                        <PixIcon name="user" size={22} />
                      </span>
                      <input
                        type="email"
                        value={loginEmail}
                        onChange={(event) => {
                          setLoginEmail(event.target.value);
                          clearFieldError("loginEmail");
                        }}
                        placeholder="Seu e-mail"
                        aria-label="E-mail"
                        autoComplete="email"
                        autoFocus
                        aria-invalid={!!fieldErrors.loginEmail}
                      />
                    </div>
                    {fieldErrors.loginEmail && <span className="auth-field__error">{fieldErrors.loginEmail}</span>}
                  </div>
                  {passwordField("loginPassword", loginPassword, setLoginPassword, "Senha", "current-password")}
                  <PixelButton
                    type="submit"
                    variant="primary"
                    size="lg"
                    block
                    loading={busy}
                    iconRight={!busy ? <PixIcon name="arrow-right" size={22} /> : undefined}
                  >
                    {busy ? "Entrando..." : "Entrar"}
                  </PixelButton>
                </form>

                <div className="auth-divider">
                  <span>ou</span>
                </div>

                <PixelButton
                  variant="secondary"
                  size="lg"
                  block
                  iconLeft={<PixIcon name="user" size={20} />}
                  onClick={() => go("signup")}
                >
                  Criar uma conta
                </PixelButton>

                <button
                  type="button"
                  className="auth-link"
                  onClick={() => {
                    setForgotEmail(normalizeEmail(loginEmail));
                    go("forgot");
                  }}
                >
                  <PixIcon name="lock" size={15} />
                  Esqueceu sua senha?
                </button>
              </>
            )}

            {step === "signup" && (
              <>
                <div className="auth-card__head">
                  <h2>Crie sua conta</h2>
                  <p>Comece a organizar suas finanças hoje</p>
                </div>
                {bannerNode}
                <form className="auth-form" onSubmit={handleSignup} noValidate>
                  <div className="auth-field-wrap">
                    <div className={["auth-field", fieldErrors.signupName ? "is-invalid" : ""].filter(Boolean).join(" ")}>
                      <span className="auth-field__icon">
                        <PixIcon name="user" size={22} />
                      </span>
                      <input
                        type="text"
                        value={signupName}
                        onChange={(event) => {
                          setSignupName(event.target.value);
                          clearFieldError("signupName");
                        }}
                        placeholder="Seu nome"
                        aria-label="Seu nome"
                        autoComplete="name"
                        maxLength={60}
                        autoFocus
                        aria-invalid={!!fieldErrors.signupName}
                      />
                    </div>
                    {fieldErrors.signupName && <span className="auth-field__error">{fieldErrors.signupName}</span>}
                  </div>
                  <div className="auth-field-wrap">
                    <div className={["auth-field", fieldErrors.signupEmail ? "is-invalid" : ""].filter(Boolean).join(" ")}>
                      <span className="auth-field__icon">
                        <PixIcon name="mail" size={22} />
                      </span>
                      <input
                        type="email"
                        value={signupEmail}
                        onChange={(event) => {
                          setSignupEmail(event.target.value);
                          clearFieldError("signupEmail");
                        }}
                        placeholder="Seu e-mail"
                        aria-label="E-mail"
                        autoComplete="email"
                        aria-invalid={!!fieldErrors.signupEmail}
                      />
                    </div>
                    {fieldErrors.signupEmail && <span className="auth-field__error">{fieldErrors.signupEmail}</span>}
                  </div>
                  {passwordField("signupPassword", signupPassword, setSignupPassword, "Crie uma senha", "new-password")}
                  {!fieldErrors.signupPassword && (
                    <span className="auth-field__help">Use pelo menos 8 caracteres.</span>
                  )}
                  {passwordField("signupConfirm", signupConfirm, setSignupConfirm, "Confirme a senha", "new-password")}
                  <PixelButton
                    type="submit"
                    variant="primary"
                    size="lg"
                    block
                    loading={busy}
                    iconRight={!busy ? <PixIcon name="arrow-right" size={22} /> : undefined}
                  >
                    {busy ? "Criando conta..." : "Criar conta"}
                  </PixelButton>
                </form>
                <button type="button" className="auth-link" onClick={() => go("login")}>
                  Já tenho uma conta — entrar
                </button>
              </>
            )}

            {step === "verify" && (
              <>
                <div className="auth-card__head">
                  <h2>Confirme seu e-mail</h2>
                  <p>
                    Enviamos um código de 6 dígitos para
                    <br />
                    <strong className="auth-email">{pendingEmail}</strong>
                  </p>
                </div>
                {bannerNode}
                <form className="auth-form" onSubmit={handleVerify} noValidate>
                  {otpBoxes}
                  <PixelButton
                    type="submit"
                    variant="primary"
                    size="lg"
                    block
                    loading={busy}
                    iconLeft={!busy ? <PixIcon name="check" size={20} /> : undefined}
                  >
                    {busy ? "Verificando..." : "Verificar e entrar"}
                  </PixelButton>
                </form>
                <p className="auth-resend">
                  Não recebeu o código?{" "}
                  <button
                    type="button"
                    className="auth-link auth-link--inline"
                    disabled={cooldown > 0 || busy}
                    onClick={() => void handleResend()}
                  >
                    {cooldown > 0 ? `Reenviar em ${cooldown}s` : "Reenviar código"}
                  </button>
                </p>
                <p className="auth-hint">Confira também a pasta de spam. O código expira em poucos minutos.</p>
                <button type="button" className="auth-link" onClick={() => go("login")}>
                  Voltar para o login
                </button>
              </>
            )}

            {step === "forgot" && (
              <>
                <div className="auth-card__head">
                  <h2>Recuperar senha</h2>
                  <p>Informe seu e-mail e enviaremos um código de verificação.</p>
                </div>
                {bannerNode}
                <form className="auth-form" onSubmit={handleForgot} noValidate>
                  <div className="auth-field-wrap">
                    <div className={["auth-field", fieldErrors.forgotEmail ? "is-invalid" : ""].filter(Boolean).join(" ")}>
                      <span className="auth-field__icon">
                        <PixIcon name="mail" size={22} />
                      </span>
                      <input
                        type="email"
                        value={forgotEmail}
                        onChange={(event) => {
                          setForgotEmail(event.target.value);
                          clearFieldError("forgotEmail");
                        }}
                        placeholder="Seu e-mail"
                        aria-label="E-mail"
                        autoComplete="email"
                        autoFocus
                        aria-invalid={!!fieldErrors.forgotEmail}
                      />
                    </div>
                    {fieldErrors.forgotEmail && <span className="auth-field__error">{fieldErrors.forgotEmail}</span>}
                  </div>
                  <PixelButton
                    type="submit"
                    variant="primary"
                    size="lg"
                    block
                    loading={busy}
                    iconRight={!busy ? <PixIcon name="arrow-right" size={22} /> : undefined}
                  >
                    {busy ? "Enviando..." : "Enviar código"}
                  </PixelButton>
                </form>
                <button type="button" className="auth-link" onClick={() => go("login")}>
                  Voltar para o login
                </button>
              </>
            )}

            {step === "reset" && (
              <>
                <div className="auth-card__head">
                  <h2>Defina uma nova senha</h2>
                  <p>
                    Digite o código enviado para
                    <br />
                    <strong className="auth-email">{pendingEmail}</strong>
                  </p>
                </div>
                {bannerNode}
                <form className="auth-form" onSubmit={handleReset} noValidate>
                  {otpBoxes}
                  {fieldErrors.resetCode && <span className="auth-field__error auth-field__error--center">{fieldErrors.resetCode}</span>}
                  {passwordField("resetPassword", resetPassword, setResetPassword, "Nova senha", "new-password")}
                  {!fieldErrors.resetPassword && (
                    <span className="auth-field__help">Use pelo menos 8 caracteres.</span>
                  )}
                  {passwordField("resetConfirm", resetConfirm, setResetConfirm, "Confirme a nova senha", "new-password")}
                  <PixelButton
                    type="submit"
                    variant="primary"
                    size="lg"
                    block
                    loading={busy}
                    iconLeft={!busy ? <PixIcon name="check" size={20} /> : undefined}
                  >
                    {busy ? "Alterando..." : "Alterar senha"}
                  </PixelButton>
                </form>
                <p className="auth-resend">
                  Não recebeu o código?{" "}
                  <button
                    type="button"
                    className="auth-link auth-link--inline"
                    disabled={cooldown > 0 || busy}
                    onClick={() => void handleResend()}
                  >
                    {cooldown > 0 ? `Reenviar em ${cooldown}s` : "Reenviar código"}
                  </button>
                </p>
                <button type="button" className="auth-link" onClick={() => go("login")}>
                  Voltar para o login
                </button>
              </>
            )}
          </div>
        </div>
        <p className="auth__footnote">Seus dados ficam protegidos na sua conta Finanças+.</p>
      </div>
    </div>
  );
}
