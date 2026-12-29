// Configuração pública do Finanças+ (URLs do projeto Neon "financas-plus").
// Nenhum segredo fica aqui: a chave do banco existe apenas dentro da Neon Function.

export const APP_NAME = "Finanças+";
export const APP_TAGLINE = "Organize. Planeje. Conquiste.";

/** URL base da Neon Auth (Managed Better Auth) do branch main. */
export const AUTH_BASE_URL =
  "https://ep-autumn-meadow-bnimxtpt.neonauth.c-10.us-east-2.aws.neon.tech/neondb/auth";

/**
 * Origem enviada nas requisições de autenticação. A Neon Auth exige o cabeçalho
 * Origin; "localhost" é uma origem confiável por padrão.
 */
export const AUTH_ORIGIN = "http://localhost:5173";

/** URL pública da Neon Function que expõe a API do app. */
export const API_BASE_URL =
  "https://br-floral-silence-bn10haz9-api.compute.c-10.us-east-2.aws.neon.tech";

/** Partição persistente usada para guardar o cookie de sessão da Neon Auth. */
export const AUTH_PARTITION = "persist:financas-auth";
