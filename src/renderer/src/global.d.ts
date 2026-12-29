import type { FinancasBridge } from "@shared/types";

declare global {
  interface Window {
    financas: FinancasBridge;
  }
}

export {};
