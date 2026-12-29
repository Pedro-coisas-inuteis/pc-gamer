// Nomes dos canais IPC usados entre preload e processo principal.

export const CHANNELS = {
  AUTH_SESSION: "auth:getSession",
  AUTH_SIGN_UP: "auth:signUp",
  AUTH_VERIFY_EMAIL: "auth:verifyEmail",
  AUTH_RESEND_VERIFICATION: "auth:resendVerification",
  AUTH_SIGN_IN: "auth:signIn",
  AUTH_SIGN_OUT: "auth:signOut",
  AUTH_REQUEST_PASSWORD_RESET: "auth:requestPasswordReset",
  AUTH_RESET_PASSWORD: "auth:resetPassword",

  DATA_LOAD: "data:load",
  DATA_UPDATE_PROFILE: "data:updateProfile",
  DATA_CREATE_GOAL: "data:createGoal",
  DATA_UPDATE_GOAL: "data:updateGoal",
  DATA_DELETE_GOAL: "data:deleteGoal",
  DATA_CREATE_TRANSACTION: "data:createTransaction",
  DATA_DELETE_TRANSACTION: "data:deleteTransaction",
  DATA_CREATE_INVESTMENT: "data:createInvestment",
  DATA_UPDATE_INVESTMENT: "data:updateInvestment",
  DATA_DELETE_INVESTMENT: "data:deleteInvestment",

  APP_VERSION: "app:version",
} as const;
