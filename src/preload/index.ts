// Preload: expõe uma API mínima e tipada para a interface (window.financas).

import { contextBridge, ipcRenderer } from "electron";
import { CHANNELS } from "../shared/channels";
import type { FinancasBridge } from "../shared/types";

const bridge: FinancasBridge = {
  auth: {
    getSession: () => ipcRenderer.invoke(CHANNELS.AUTH_SESSION),
    signUp: (input) => ipcRenderer.invoke(CHANNELS.AUTH_SIGN_UP, input),
    verifyEmail: (input) => ipcRenderer.invoke(CHANNELS.AUTH_VERIFY_EMAIL, input),
    resendVerification: (input) => ipcRenderer.invoke(CHANNELS.AUTH_RESEND_VERIFICATION, input),
    signIn: (input) => ipcRenderer.invoke(CHANNELS.AUTH_SIGN_IN, input),
    signOut: () => ipcRenderer.invoke(CHANNELS.AUTH_SIGN_OUT),
    requestPasswordReset: (input) => ipcRenderer.invoke(CHANNELS.AUTH_REQUEST_PASSWORD_RESET, input),
    resetPassword: (input) => ipcRenderer.invoke(CHANNELS.AUTH_RESET_PASSWORD, input),
  },
  data: {
    load: () => ipcRenderer.invoke(CHANNELS.DATA_LOAD),
    updateProfile: (input) => ipcRenderer.invoke(CHANNELS.DATA_UPDATE_PROFILE, input),
    createGoal: (input) => ipcRenderer.invoke(CHANNELS.DATA_CREATE_GOAL, input),
    updateGoal: (id, input) => ipcRenderer.invoke(CHANNELS.DATA_UPDATE_GOAL, id, input),
    deleteGoal: (id) => ipcRenderer.invoke(CHANNELS.DATA_DELETE_GOAL, id),
    createTransaction: (input) => ipcRenderer.invoke(CHANNELS.DATA_CREATE_TRANSACTION, input),
    deleteTransaction: (id) => ipcRenderer.invoke(CHANNELS.DATA_DELETE_TRANSACTION, id),
    createInvestment: (input) => ipcRenderer.invoke(CHANNELS.DATA_CREATE_INVESTMENT, input),
    updateInvestment: (id, input) => ipcRenderer.invoke(CHANNELS.DATA_UPDATE_INVESTMENT, id, input),
    deleteInvestment: (id) => ipcRenderer.invoke(CHANNELS.DATA_DELETE_INVESTMENT, id),
  },
  app: {
    getVersion: () => ipcRenderer.invoke(CHANNELS.APP_VERSION),
  },
};

contextBridge.exposeInMainWorld("financas", bridge);
