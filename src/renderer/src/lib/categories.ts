// Categorias de investimento explicadas para quem está começando.

import type { GoalIcon, InvestmentCategory } from "@shared/types";
import type { IconName } from "@/components/PixIcon";

export type RiskLevel = "Baixo" | "Médio" | "Alto";

export interface CategoryInfo {
  id: InvestmentCategory;
  label: string;
  risk: RiskLevel;
  riskLevel: 1 | 2 | 3;
  icon: IconName;
  /** Cor usada nos gráficos. */
  color: string;
  /** Explicação em linguagem simples. */
  description: string;
  /** Exemplos de investimentos da categoria. */
  examples: string;
  /** Cuidado ou dica rápida. */
  tip: string;
}

export const CATEGORY_ORDER: InvestmentCategory[] = [
  "poupanca",
  "renda_fixa",
  "fundos",
  "acoes",
  "cripto",
  "outros",
];

export const CATEGORIES: Record<InvestmentCategory, CategoryInfo> = {
  poupanca: {
    id: "poupanca",
    label: "Poupança",
    risk: "Baixo",
    riskLevel: 1,
    icon: "piggy",
    color: "#A9A4E8",
    description:
      "O jeito mais tradicional de guardar dinheiro no Brasil. É simples e seguro, mas rende pouco: muitas vezes menos que a inflação.",
    examples: "Conta poupança do banco",
    tip: "Boa para emergências pequenas, mas não costuma ser a melhor escolha para objetivos de longo prazo.",
  },
  renda_fixa: {
    id: "renda_fixa",
    label: "Renda Fixa",
    risk: "Baixo",
    riskLevel: 1,
    icon: "shield",
    color: "#63D9A6",
    description:
      "Você empresta dinheiro para o governo ou para um banco e eles te pagam juros. As regras de rendimento são combinadas lá no início.",
    examples: "Tesouro Direto, CDB, LCI e LCA",
    tip: "Costuma ser um bom primeiro passo. Fique atento ao prazo e à liquidez (quando você pode resgatar).",
  },
  fundos: {
    id: "fundos",
    label: "Fundos",
    risk: "Médio",
    riskLevel: 2,
    icon: "pie",
    color: "#66B5EC",
    description:
      "Você junta seu dinheiro com o de outras pessoas e um profissional especializado decide onde investir. Você compra cotas do fundo.",
    examples: "Fundos DI, multimercado e de ações",
    tip: "Leia a taxa de administração e o regulamento. Fundos com taxa alta podem comer parte do seu rendimento.",
  },
  acoes: {
    id: "acoes",
    label: "Ações",
    risk: "Alto",
    riskLevel: 3,
    icon: "stocks",
    color: "#41C9B0",
    description:
      "Você compra um pedacinho de uma empresa e vira sócio dela. Se a empresa cresce, o valor pode subir; se não, pode cair bastante.",
    examples: "PETR4, VALE3, ITSA4 (na B3)",
    tip: "Os preços oscilam muito no curto prazo. Invista apenas dinheiro que você não vai precisar por vários anos.",
  },
  cripto: {
    id: "cripto",
    label: "Criptomoedas",
    risk: "Alto",
    riskLevel: 3,
    icon: "bitcoin",
    color: "#F6C64A",
    description:
      "Moedas digitais que existem só na internet e não são controladas por bancos ou governos. Podem valorizar muito, mas também despencar.",
    examples: "Bitcoin (BTC), Ethereum (ETH)",
    tip: "É uma das categorias mais arriscadas. Nunca coloque aqui o dinheiro da sua reserva de emergência.",
  },
  outros: {
    id: "outros",
    label: "Outros",
    risk: "Médio",
    riskLevel: 2,
    icon: "gem",
    color: "#F29C4B",
    description:
      "Investimentos que não se encaixam nas outras categorias, como ouro, imóveis ou fundos imobiliários. Cada um tem regras próprias.",
    examples: "Ouro, imóveis, FIIs, dólar",
    tip: "Antes de investir, entenda bem como o produto funciona e quais são os custos envolvidos.",
  },
};

export const CATEGORY_LIST: CategoryInfo[] = CATEGORY_ORDER.map((id) => CATEGORIES[id]);

export function categoryLabel(category: InvestmentCategory): string {
  return CATEGORIES[category]?.label ?? "Outros";
}

// ---------------------------------------------------------------------------
// Ícones dos objetivos
// ---------------------------------------------------------------------------

export interface GoalIconInfo {
  id: GoalIcon;
  label: string;
  icon: IconName;
}

export const GOAL_ICON_LIST: GoalIconInfo[] = [
  { id: "gamepad", label: "Games", icon: "gamepad-big" },
  { id: "plane", label: "Viagem", icon: "plane-big" },
  { id: "car", label: "Carro", icon: "car" },
  { id: "house", label: "Casa", icon: "house" },
  { id: "graduation", label: "Estudos", icon: "graduation" },
  { id: "ring", label: "Casal", icon: "ring" },
  { id: "laptop", label: "Tecnologia", icon: "laptop" },
  { id: "gift", label: "Presente", icon: "gift" },
  { id: "bike", label: "Bike", icon: "bike" },
  { id: "shield", label: "Reserva", icon: "shield" },
  { id: "target", label: "Meta", icon: "target-heading" },
  { id: "star", label: "Sonho", icon: "star" },
];

export function goalIconName(icon: GoalIcon): IconName {
  return GOAL_ICON_LIST.find((item) => item.id === icon)?.icon ?? "target-heading";
}

// ---------------------------------------------------------------------------
// Guia rápido para iniciantes
// ---------------------------------------------------------------------------

export interface QuickStep {
  step: number;
  title: string;
  text: string;
}

export const QUICK_GUIDE: QuickStep[] = [
  {
    step: 1,
    title: "Monte sua reserva",
    text: "Antes de investir, guarde de 3 a 6 meses dos seus gastos essenciais em algo seguro e fácil de resgatar.",
  },
  {
    step: 2,
    title: "Comece pelo simples",
    text: "Renda fixa (Tesouro Direto, CDB, LCI/LCA) costuma ser o primeiro passo de quem está começando.",
  },
  {
    step: 3,
    title: "Diversifique",
    text: "Não coloque todo o dinheiro em um só lugar. Espalhe entre categorias diferentes para reduzir o risco.",
  },
  {
    step: 4,
    title: "Estude antes de arriscar",
    text: "Entenda o produto, os prazos e os custos. Na dúvida, não invista: pergunte e pesquise mais.",
  },
];
