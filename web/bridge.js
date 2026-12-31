// Ponte do Finanças+ para o navegador.
// Expõe window.financas com a mesma API do preload do Electron, mas conversando
// com o próprio servidor web (mesma origem) por fetch.

(function () {
  "use strict";

  async function call(path, method, body) {
    try {
      const init = {
        method: method || "GET",
        credentials: "same-origin",
        cache: "no-store",
        headers: { Accept: "application/json" },
      };
      if (body !== undefined) {
        init.headers["Content-Type"] = "application/json";
        init.body = JSON.stringify(body);
      }
      const res = await fetch(path, init);
      let data = null;
      try {
        const text = await res.text();
        data = text ? JSON.parse(text) : null;
      } catch (_) {
        data = null;
      }
      if (!res.ok || !data || typeof data !== "object") {
        return {
          ok: false,
          code: "HTTP_" + res.status,
          error: "Não foi possível concluir a operação. Tente novamente.",
        };
      }
      return data;
    } catch (_) {
      return {
        ok: false,
        code: "NETWORK",
        error: "Não foi possível conectar ao servidor. Verifique sua internet e tente novamente.",
      };
    }
  }

  const bridge = {
    auth: {
      getSession: () => call("/web/auth/session", "GET"),
      signUp: (input) => call("/web/auth/sign-up", "POST", input),
      verifyEmail: (input) => call("/web/auth/verify-email", "POST", input),
      resendVerification: (input) => call("/web/auth/resend-verification", "POST", input),
      signIn: (input) => call("/web/auth/sign-in", "POST", input),
      signOut: () => call("/web/auth/sign-out", "POST", {}),
      requestPasswordReset: (input) => call("/web/auth/request-password-reset", "POST", input),
      resetPassword: (input) => call("/web/auth/reset-password", "POST", input),
    },
    data: {
      load: () => call("/web/data/load", "POST", {}),
      updateProfile: (input) => call("/web/data/update-profile", "POST", { input: input }),
      createGoal: (input) => call("/web/data/create-goal", "POST", { input: input }),
      updateGoal: (id, input) => call("/web/data/update-goal", "POST", { id: id, input: input }),
      deleteGoal: (id) => call("/web/data/delete-goal", "POST", { id: id }),
      createTransaction: (input) =>
        call("/web/data/create-transaction", "POST", { input: input }),
      deleteTransaction: (id) => call("/web/data/delete-transaction", "POST", { id: id }),
      createInvestment: (input) => call("/web/data/create-investment", "POST", { input: input }),
      updateInvestment: (id, input) =>
        call("/web/data/update-investment", "POST", { id: id, input: input }),
      deleteInvestment: (id) => call("/web/data/delete-investment", "POST", { id: id }),
    },
    app: {
      getVersion: async () => {
        try {
          const res = await fetch("/web/version", {
            credentials: "same-origin",
            cache: "no-store",
            headers: { Accept: "application/json" },
          });
          const data = await res.json();
          return typeof data?.version === "string" && data.version ? data.version : "1.0.0";
        } catch (_) {
          return "1.0.0";
        }
      },
    },
  };

  window.financas = bridge;
})();
