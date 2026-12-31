/**
 * Finanças+ API — Neon Function (Hono + Postgres).
 *
 * Todas as rotas /api/* exigem um JWT válido da Neon Auth (Managed Better Auth)
 * no cabeçalho Authorization: Bearer <token>. O dono dos dados é sempre o
 * "sub" do token; nenhum id de usuário vindo do cliente é aceito.
 */
import { Hono } from "hono";
import { Pool } from "pg";
import { attachDatabasePool } from "@neon/functions";
import { createRemoteJWKSet, jwtVerify } from "jose";
import { z } from "zod";

// ---------------------------------------------------------------------------
// Infraestrutura
// ---------------------------------------------------------------------------

const pool = new Pool({ connectionString: process.env.DATABASE_URL, max: 5 });
attachDatabasePool(pool);

const jwks = createRemoteJWKSet(new URL(process.env.NEON_AUTH_JWKS_URL!));
const issuer = new URL(process.env.NEON_AUTH_BASE_URL!).origin;

type AppEnv = { Variables: { userId: string } };
const app = new Hono<AppEnv>();

// ---------------------------------------------------------------------------
// CORS (versão web estática chama a API diretamente do navegador)
// ---------------------------------------------------------------------------

const allowedOrigins = new Set(
  [
    "https://pc-gamer-v7ss.onrender.com",
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    ...(process.env.WEB_ORIGINS ?? "").split(",").map((value) => value.trim()),
  ].filter(Boolean),
);

app.use("*", async (c, next) => {
  const origin = c.req.header("origin");
  c.header("Vary", "Origin");
  if (origin && allowedOrigins.has(origin)) {
    c.header("Access-Control-Allow-Origin", origin);
    c.header("Access-Control-Allow-Methods", "GET, POST, PATCH, DELETE, OPTIONS");
    c.header("Access-Control-Allow-Headers", "Authorization, Content-Type, Accept");
    c.header("Access-Control-Max-Age", "86400");
  }
  if (c.req.method === "OPTIONS") return c.body(null, 204);
  await next();
});

// ---------------------------------------------------------------------------
// Validação
// ---------------------------------------------------------------------------

const GOAL_ICONS = [
  "gamepad",
  "plane",
  "car",
  "house",
  "graduation",
  "ring",
  "laptop",
  "gift",
  "bike",
  "shield",
  "target",
  "star",
] as const;

const INVESTMENT_CATEGORIES = [
  "poupanca",
  "renda_fixa",
  "fundos",
  "acoes",
  "cripto",
  "outros",
] as const;

const isoDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Data inválida")
  .refine((value) => {
    const parsed = new Date(`${value}T00:00:00Z`);
    return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
  }, "Data inválida");

const MAX_MONEY = 999_999_999.99;
const money = z.number().finite().positive().max(MAX_MONEY);
const nonNegativeMoney = z.number().finite().min(0).max(MAX_MONEY);

const profileUpdateSchema = z.object({ monthlyGoal: nonNegativeMoney });

const goalFields = {
  name: z.string().trim().min(1, "Informe um nome").max(60, "Nome muito longo"),
  targetAmount: money,
  icon: z.enum(GOAL_ICONS),
  deadline: isoDate.nullable(),
};
const goalCreateSchema = z.object({
  name: goalFields.name,
  targetAmount: goalFields.targetAmount,
  icon: goalFields.icon.optional(),
  deadline: goalFields.deadline.optional(),
});
const goalUpdateSchema = z.object(goalFields).partial();

const transactionCreateSchema = z.object({
  type: z.enum(["saved", "withdrawal"]),
  amount: money,
  description: z.string().trim().max(80, "Descrição muito longa").optional(),
  goalId: z.uuid().nullable().optional(),
  occurredOn: isoDate,
});

const investmentFields = {
  name: z.string().trim().min(1, "Informe um nome").max(60, "Nome muito longo"),
  category: z.enum(INVESTMENT_CATEGORIES),
  amountInvested: money,
  currentValue: nonNegativeMoney,
  investedOn: isoDate,
};
const investmentCreateSchema = z.object({
  name: investmentFields.name,
  category: investmentFields.category,
  amountInvested: investmentFields.amountInvested,
  currentValue: investmentFields.currentValue.optional(),
  investedOn: investmentFields.investedOn.optional(),
});
const investmentUpdateSchema = z.object(investmentFields).partial();

const round2 = (value: number) => Math.round(value * 100) / 100;

// ---------------------------------------------------------------------------
// Mapeadores (snake_case do Postgres -> camelCase da API)
// ---------------------------------------------------------------------------

type Row = Record<string, any>;

const mapProfile = (row: Row) => ({ monthlyGoal: Number(row.monthly_goal) });

const mapGoal = (row: Row) => ({
  id: row.id as string,
  name: row.name as string,
  targetAmount: Number(row.target_amount),
  icon: row.icon as string,
  deadline: (row.deadline as string | null) ?? null,
  createdAt: row.created_at as string,
});

const mapTransaction = (row: Row) => ({
  id: row.id as string,
  goalId: (row.goal_id as string | null) ?? null,
  type: row.type as "saved" | "withdrawal",
  amount: Number(row.amount),
  description: (row.description as string) ?? "",
  occurredOn: row.occurred_on as string,
  createdAt: row.created_at as string,
});

const mapInvestment = (row: Row) => ({
  id: row.id as string,
  name: row.name as string,
  category: row.category as string,
  amountInvested: Number(row.amount_invested),
  currentValue: Number(row.current_value),
  investedOn: row.invested_on as string,
  createdAt: row.created_at as string,
});

const GOAL_COLUMNS = `id, name, target_amount, icon, to_char(deadline, 'YYYY-MM-DD') as deadline, created_at`;
const TX_COLUMNS = `id, goal_id, type, amount, description, to_char(occurred_on, 'YYYY-MM-DD') as occurred_on, created_at`;
const INV_COLUMNS = `id, name, category, amount_invested, current_value, to_char(invested_on, 'YYYY-MM-DD') as invested_on, created_at`;

// ---------------------------------------------------------------------------
// Rotas públicas
// ---------------------------------------------------------------------------

app.get("/health", (c) => c.json({ ok: true, service: "financas-plus-api" }));

// ---------------------------------------------------------------------------
// Autenticação (JWT da Neon Auth via JWKS)
// ---------------------------------------------------------------------------

app.use("/api/*", async (c, next) => {
  const header = c.req.header("authorization");
  if (!header?.toLowerCase().startsWith("bearer ")) {
    return c.json({ error: "Não autenticado." }, 401);
  }

  try {
    const { payload } = await jwtVerify(header.slice(7).trim(), jwks, { issuer });
    if (typeof payload.sub !== "string" || payload.sub.length === 0) {
      return c.json({ error: "Não autenticado." }, 401);
    }
    c.set("userId", payload.sub);
  } catch (error) {
    console.warn("[auth] token rejeitado:", (error as Error)?.message);
    return c.json({ error: "Sessão inválida ou expirada." }, 401);
  }

  await next();
});

// ---------------------------------------------------------------------------
// Helpers de banco
// ---------------------------------------------------------------------------

async function ensureProfile(userId: string) {
  await pool.query(
    `insert into profiles (user_id) values ($1) on conflict (user_id) do nothing`,
    [userId],
  );
}

async function readBody<S extends z.ZodType>(
  c: any,
  schema: S,
): Promise<{ ok: true; data: z.output<S> } | { ok: false; response: Response }> {
  let raw: unknown;
  try {
    raw = await c.req.json();
  } catch {
    return { ok: false, response: c.json({ error: "Corpo da requisição inválido." }, 400) };
  }
  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    const first = parsed.error.issues[0];
    const message = first?.message || "Dados inválidos.";
    return { ok: false, response: c.json({ error: message }, 400) };
  }
  return { ok: true, data: parsed.data as z.output<S> };
}

// ---------------------------------------------------------------------------
// Perfil / configurações
// ---------------------------------------------------------------------------

app.get("/api/me", async (c) => {
  const userId = c.get("userId");
  await ensureProfile(userId);
  const { rows } = await pool.query(`select monthly_goal from profiles where user_id = $1`, [userId]);
  return c.json({ profile: mapProfile(rows[0]) });
});

app.patch("/api/me", async (c) => {
  const userId = c.get("userId");
  const body = await readBody(c, profileUpdateSchema);
  if (!body.ok) return body.response;

  await ensureProfile(userId);
  const { rows } = await pool.query(
    `update profiles set monthly_goal = $2, updated_at = now() where user_id = $1 returning monthly_goal`,
    [userId, round2(body.data.monthlyGoal)],
  );
  return c.json({ profile: mapProfile(rows[0]) });
});

// ---------------------------------------------------------------------------
// Carga inicial (tudo de uma vez)
// ---------------------------------------------------------------------------

app.get("/api/data", async (c) => {
  const userId = c.get("userId");
  await ensureProfile(userId);

  const [profile, goals, transactions, investments] = await Promise.all([
    pool.query(`select monthly_goal from profiles where user_id = $1`, [userId]),
    pool.query(`select ${GOAL_COLUMNS} from goals where user_id = $1 order by created_at asc`, [userId]),
    pool.query(
      `select ${TX_COLUMNS} from transactions where user_id = $1 order by occurred_on desc, created_at desc`,
      [userId],
    ),
    pool.query(
      `select ${INV_COLUMNS} from investments where user_id = $1 order by invested_on desc, created_at desc`,
      [userId],
    ),
  ]);

  return c.json({
    profile: mapProfile(profile.rows[0]),
    goals: goals.rows.map(mapGoal),
    transactions: transactions.rows.map(mapTransaction),
    investments: investments.rows.map(mapInvestment),
  });
});

// ---------------------------------------------------------------------------
// Objetivos
// ---------------------------------------------------------------------------

app.post("/api/goals", async (c) => {
  const userId = c.get("userId");
  const body = await readBody(c, goalCreateSchema);
  if (!body.ok) return body.response;
  const input = body.data;

  const { rows } = await pool.query(
    `insert into goals (user_id, name, target_amount, icon, deadline)
     values ($1, $2, $3, $4, $5)
     returning ${GOAL_COLUMNS}`,
    [
      userId,
      input.name,
      round2(input.targetAmount),
      input.icon ?? "target",
      input.deadline ?? null,
    ],
  );
  return c.json({ goal: mapGoal(rows[0]) }, 201);
});

app.patch("/api/goals/:id", async (c) => {
  const userId = c.get("userId");
  const id = c.req.param("id");
  if (!z.uuid().safeParse(id).success) return c.json({ error: "Objetivo não encontrado." }, 404);

  const body = await readBody(c, goalUpdateSchema);
  if (!body.ok) return body.response;
  const input = body.data;

  const current = await pool.query(`select ${GOAL_COLUMNS} from goals where id = $1 and user_id = $2`, [
    id,
    userId,
  ]);
  if (current.rowCount === 0) return c.json({ error: "Objetivo não encontrado." }, 404);
  const existing = mapGoal(current.rows[0]);

  const { rows } = await pool.query(
    `update goals
        set name = $3, target_amount = $4, icon = $5, deadline = $6, updated_at = now()
      where id = $1 and user_id = $2
      returning ${GOAL_COLUMNS}`,
    [
      id,
      userId,
      input.name ?? existing.name,
      input.targetAmount !== undefined ? round2(input.targetAmount) : existing.targetAmount,
      input.icon ?? existing.icon,
      input.deadline !== undefined ? input.deadline : existing.deadline,
    ],
  );
  return c.json({ goal: mapGoal(rows[0]) });
});

app.delete("/api/goals/:id", async (c) => {
  const userId = c.get("userId");
  const id = c.req.param("id");
  if (!z.uuid().safeParse(id).success) return c.json({ error: "Objetivo não encontrado." }, 404);

  const result = await pool.query(`delete from goals where id = $1 and user_id = $2 returning id`, [
    id,
    userId,
  ]);
  if (result.rowCount === 0) return c.json({ error: "Objetivo não encontrado." }, 404);
  return c.json({ ok: true });
});

// ---------------------------------------------------------------------------
// Movimentações (guardar dinheiro / resgatar)
// ---------------------------------------------------------------------------

app.post("/api/transactions", async (c) => {
  const userId = c.get("userId");
  const body = await readBody(c, transactionCreateSchema);
  if (!body.ok) return body.response;
  const input = body.data;

  let goalId: string | null = null;
  if (input.goalId) {
    const goal = await pool.query(`select id from goals where id = $1 and user_id = $2`, [
      input.goalId,
      userId,
    ]);
    if (goal.rowCount === 0) return c.json({ error: "Objetivo não encontrado." }, 400);
    goalId = input.goalId;
  }

  const { rows } = await pool.query(
    `insert into transactions (user_id, goal_id, type, amount, description, occurred_on)
     values ($1, $2, $3, $4, $5, $6)
     returning ${TX_COLUMNS}`,
    [userId, goalId, input.type, round2(input.amount), input.description ?? "", input.occurredOn],
  );
  return c.json({ transaction: mapTransaction(rows[0]) }, 201);
});

app.delete("/api/transactions/:id", async (c) => {
  const userId = c.get("userId");
  const id = c.req.param("id");
  if (!z.uuid().safeParse(id).success) return c.json({ error: "Movimentação não encontrada." }, 404);

  const result = await pool.query(
    `delete from transactions where id = $1 and user_id = $2 returning id`,
    [id, userId],
  );
  if (result.rowCount === 0) return c.json({ error: "Movimentação não encontrada." }, 404);
  return c.json({ ok: true });
});

// ---------------------------------------------------------------------------
// Investimentos
// ---------------------------------------------------------------------------

app.post("/api/investments", async (c) => {
  const userId = c.get("userId");
  const body = await readBody(c, investmentCreateSchema);
  if (!body.ok) return body.response;
  const input = body.data;

  const amountInvested = round2(input.amountInvested);
  const currentValue =
    input.currentValue !== undefined ? round2(input.currentValue) : amountInvested;

  const { rows } = await pool.query(
    `insert into investments (user_id, name, category, amount_invested, current_value, invested_on)
     values ($1, $2, $3, $4, $5, $6)
     returning ${INV_COLUMNS}`,
    [userId, input.name, input.category, amountInvested, currentValue, input.investedOn ?? new Date().toISOString().slice(0, 10)],
  );
  return c.json({ investment: mapInvestment(rows[0]) }, 201);
});

app.patch("/api/investments/:id", async (c) => {
  const userId = c.get("userId");
  const id = c.req.param("id");
  if (!z.uuid().safeParse(id).success) return c.json({ error: "Investimento não encontrado." }, 404);

  const body = await readBody(c, investmentUpdateSchema);
  if (!body.ok) return body.response;
  const input = body.data;

  const current = await pool.query(
    `select ${INV_COLUMNS} from investments where id = $1 and user_id = $2`,
    [id, userId],
  );
  if (current.rowCount === 0) return c.json({ error: "Investimento não encontrado." }, 404);
  const existing = mapInvestment(current.rows[0]);

  const { rows } = await pool.query(
    `update investments
        set name = $3, category = $4, amount_invested = $5, current_value = $6, invested_on = $7, updated_at = now()
      where id = $1 and user_id = $2
      returning ${INV_COLUMNS}`,
    [
      id,
      userId,
      input.name ?? existing.name,
      input.category ?? existing.category,
      input.amountInvested !== undefined ? round2(input.amountInvested) : existing.amountInvested,
      input.currentValue !== undefined ? round2(input.currentValue) : existing.currentValue,
      input.investedOn ?? existing.investedOn,
    ],
  );
  return c.json({ investment: mapInvestment(rows[0]) });
});

app.delete("/api/investments/:id", async (c) => {
  const userId = c.get("userId");
  const id = c.req.param("id");
  if (!z.uuid().safeParse(id).success) return c.json({ error: "Investimento não encontrado." }, 404);

  const result = await pool.query(
    `delete from investments where id = $1 and user_id = $2 returning id`,
    [id, userId],
  );
  if (result.rowCount === 0) return c.json({ error: "Investimento não encontrado." }, 404);
  return c.json({ ok: true });
});

// ---------------------------------------------------------------------------

app.notFound((c) => c.json({ error: "Rota não encontrada." }, 404));

app.onError((error, c) => {
  console.error("[api] erro inesperado:", error);
  return c.json({ error: "Erro interno do servidor." }, 500);
});

export default app;
