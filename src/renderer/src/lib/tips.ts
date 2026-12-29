// Dicas do dia: uma nova a cada dia, de forma determinística.

export interface Tip {
  title: string;
  text: string;
}

export const DASHBOARD_TIPS: Tip[] = [
  {
    title: "Pague-se primeiro!",
    text: "Assim que o salário cair, separe primeiro o valor que você pretende guardar. O que sobra é que vira gasto.",
  },
  {
    title: "Pequenos valores somam",
    text: "Guardar R$ 10 por dia parece pouco, mas vira R$ 300 no fim do mês. A constância vale mais que o valor.",
  },
  {
    title: "Dê nome aos seus sonhos",
    text: "Quem define uma meta clara economiza mais. Crie um objetivo com nome, valor e prazo para ficar mais fácil.",
  },
  {
    title: "Evite compras por impulso",
    text: "Antes de comprar algo que não estava nos planos, espere 24 horas. Muitas vontades passam nesse tempo.",
  },
  {
    title: "Tenha uma reserva de emergência",
    text: "Antes de investir, guarde de 3 a 6 meses dos seus gastos essenciais em um lugar seguro e fácil de resgatar.",
  },
  {
    title: "Revise seus gastos fixos",
    text: "Assinaturas esquecidas consomem seu dinheiro todo mês. Vale a pena conferir a lista de vez em quando.",
  },
  {
    title: "Comemore cada conquista",
    text: "Acompanhar o progresso das metas aumenta a motivação para continuar guardando. Olhe sua barra de progresso!",
  },
  {
    title: "Automatize o que puder",
    text: "Programe uma transferência para a sua reserva logo no dia do pagamento. Guardar fica mais fácil quando vira rotina.",
  },
];

export const INVESTMENT_TIPS: Tip[] = [
  {
    title: "Diversifique seus investimentos!",
    text: "Espalhar seu dinheiro entre diferentes tipos de investimento ajuda a reduzir riscos e aumenta as chances de bons resultados no longo prazo.",
  },
  {
    title: "Risco e retorno andam juntos",
    text: "Quanto maior o potencial de ganho, maior o risco de perda. Invista apenas em produtos que você entende bem.",
  },
  {
    title: "Comece pela renda fixa",
    text: "Tesouro Direto, CDB, LCI e LCA costumam ser bons primeiros passos para quem está começando a investir.",
  },
  {
    title: "Desconfie de lucro fácil",
    text: "Retorno garantido e muito acima do mercado é sinal de alerta. Promessas milagrosas costumam esconder golpes.",
  },
  {
    title: "Invista o que não vai faltar",
    text: "Mantenha a reserva de emergência em investimentos seguros e com resgate fácil antes de buscar opções mais arrojadas.",
  },
  {
    title: "Estude antes de colocar dinheiro",
    text: "Entenda o produto, os prazos e as taxas. Na dúvida, não invista: pergunte, pesquise e compare.",
  },
  {
    title: "Pense no longo prazo",
    text: "Oscilações fazem parte do caminho. Quem investe com foco nos objetivos sente muito menos as quedas do mercado.",
  },
  {
    title: "Reinvista seus ganhos",
    text: "Deixar os rendimentos trabalhando por você é o que faz o patrimônio crescer de forma consistente ao longo dos anos.",
  },
];

export function pickTip(pool: Tip[], date: Date = new Date()): Tip {
  const startOfYear = new Date(date.getFullYear(), 0, 0);
  const dayOfYear = Math.floor((date.getTime() - startOfYear.getTime()) / 86_400_000);
  return pool[Math.abs(dayOfYear) % pool.length];
}
