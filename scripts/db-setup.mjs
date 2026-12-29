// Aplica o esquema SQL (server/schema.sql) no banco Neon do projeto.
// Uso: node scripts/db-setup.mjs
import { readFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import pg from "pg";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");

function loadEnvLocal() {
  const env = {};
  try {
    const raw = readFileSync(resolve(root, ".env.local"), "utf8");
    for (const line of raw.split(/\r?\n/)) {
      const match = line.match(/^([A-Z0-9_]+)=(.*)$/);
      if (match) env[match[1]] = match[2].replace(/^"|"$/g, "");
    }
  } catch {
    // sem .env.local
  }
  return env;
}

const env = { ...loadEnvLocal(), ...process.env };
const connectionString = env.DATABASE_URL_UNPOOLED || env.DATABASE_URL;

if (!connectionString) {
  console.error("DATABASE_URL não encontrado. Rode `neon env pull` primeiro.");
  process.exit(1);
}

const sql = readFileSync(resolve(root, "server", "schema.sql"), "utf8");
const client = new pg.Client({ connectionString });

try {
  await client.connect();
  await client.query(sql);
  const tables = await client.query(
    `select table_name from information_schema.tables where table_schema = 'public' order by table_name`,
  );
  console.log("Esquema aplicado. Tabelas:", tables.rows.map((r) => r.table_name).join(", "));
} finally {
  await client.end();
}
