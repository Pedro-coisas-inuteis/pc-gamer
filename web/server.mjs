// Servidor web do Finanças+ (para Render / qualquer host Node).
//
// - Serve a interface (build do renderer em out/renderer) e injeta /web-bridge.js,
//   que expõe window.financas no navegador com a mesma API do preload do Electron.
// - Faz proxy da autenticação (Neon Auth) guardando a sessão num cookie HttpOnly
//   first-party (financas_session), do mesmo jeito que o Electron usa uma partição
//   persistente para o cookie da Neon Auth.
// - Faz proxy da API (Neon Function) anexando o JWT da Neon Auth.
//
// Nenhum segredo é necessário: as URLs abaixo são públicas.

import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { readFile } from "node:fs/promises";
import { createHash } from "node:crypto";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, "..");

const PORT = Number(process.env.PORT) || 3000;
const HOST = process.env.HOST || "0.0.0.0";

const AUTH_BASE_URL =
  process.env.AUTH_BASE_URL ||
  "https://ep-autumn-meadow-bnimxtpt.neonauth.c-10.us-east-2.aws.neon.tech/neondb/auth";
const AUTH_ORIGIN = process.env.AUTH_ORIGIN || "http://localhost:5173";
const API_BASE_URL =
  process.env.API_BASE_URL ||
  "https://br-floral-silence-bn10haz9-api.compute.c-10.us-east-2.aws.neon.tech";

const RENDERER_DIR = process.env.RENDERER_DIR
  ? path.resolve(process.env.RENDERER_DIR)
  : path.join(ROOT_DIR, "out", "renderer");
const BRIDGE_FILE = path.join(__dirname, "bridge.js");

let APP_VERSION = "1.0.0";
try {
  const pkg = JSON.parse(await readFile(path.join(ROOT_DIR, "package.json"), "utf8"));
  if (typeof pkg.version === "string" && pkg.version) APP_VERSION = pkg.version;
} catch {
  /* usa a versão padrão */
}

const SESSION_COOKIE = "financas_session";
const SESSION_MAX_AGE = 7 * 24 * 60 * 60; // 7 dias (mesmo prazo da sessão da Neon Auth)
const TOKEN_TTL_MS = 5 * 60 * 1000;

// ---------------------------------------------------------------------------
// Utilidades gerais
// ---------------------------------------------------------------------------

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".map": "application/json; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".gif": "image/gif",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
  ".webp": "image/webp",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".ttf": "font/ttf",
  ".otf": "font/otf",
  ".txt": "text/plain; charset=utf-8",
  ".webmanifest": "application/manifest+json; charset=utf-8",
};

function isSecureRequest(req) {
  if (process.env.COOKIE_SECURE === "1") return true;
  const proto = String(req.headers["x-forwarded-proto"] || "").split(",")[0].trim();
  return proto === "https" || Boolean(req.socket.encrypted);
}

function parseCookies(header) {
  const out = {};
  if (typeof header !== "string" || !header) return out;
  for (const part of header.split(";")) {
    const idx = part.indexOf("=");
    if (idx <= 0) continue;
    const name = part.slice(0, idx).trim();
    const value = part.slice(idx + 1).trim();
    if (name) out[name] = value;
  }
  return out;
}

function sanitizeSessionCookies(raw) {
  if (!Array.isArray(raw)) return null;
  const list = [];
  for (const item of raw) {
    if (!item || typeof item.name !== "string" || typeof item.value !== "string") continue;
    if (!/^[A-Za-z0-9_.-]+$/.test(item.name)) continue;
    if (!item.value || /[;\r\n\0]/.test(item.value)) continue;
    list.push({ name: item.name, value: item.value });
  }
  return list.length ? list : null;
}

function readSession(req) {
  const raw = parseCookies(req.headers.cookie)[SESSION_COOKIE];
  if (!raw || raw.length > 3500) return null;
  try {
    const json = Buffer.from(raw, "base64url").toString("utf8");
    return sanitizeSessionCookies(JSON.parse(json));
  } catch {
    return null;
  }
}

function sessionCookieHeader(cookies, req) {
  const value = Buffer.from(JSON.stringify(cookies), "utf8").toString("base64url");
  const parts = [
    `${SESSION_COOKIE}=${value}`,
    "Path=/",
    "HttpOnly",
    "SameSite=Lax",
    `Max-Age=${SESSION_MAX_AGE}`,
  ];
  if (isSecureRequest(req)) parts.push("Secure");
  return parts.join("; ");
}

function clearSessionCookieHeader(req) {
  const parts = [`${SESSION_COOKIE}=`, "Path=/", "HttpOnly", "SameSite=Lax", "Max-Age=0"];
  if (isSecureRequest(req)) parts.push("Secure");
  return parts.join("; ");
}

function cookieListToHeader(cookies) {
  return cookies.map((c) => `${c.name}=${c.value}`).join("; ");
}

function sameOrigin(req) {
  const origin = req.headers.origin;
  if (!origin) return true;
  const host = String(req.headers["x-forwarded-host"] || req.headers.host || "")
    .split(",")[0]
    .trim();
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

function readJsonBody(req, limit = 100 * 1024) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on("data", (chunk) => {
      size += chunk.length;
      if (size > limit) {
        reject(Object.assign(new Error("too_large"), { code: "TOO_LARGE" }));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => {
      if (!chunks.length) return resolve({});
      const text = Buffer.concat(chunks).toString("utf8");
      if (!text.trim()) return resolve({});
      try {
        resolve(JSON.parse(text));
      } catch {
        reject(Object.assign(new Error("invalid_json"), { code: "INVALID_JSON" }));
      }
    });
    req.on("error", (error) => reject(error));
  });
}

function sendJson(res, status, payload, extraHeaders = {}) {
  const body = JSON.stringify(payload);
  const headers = {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "Content-Length": Buffer.byteLength(body),
    ...extraHeaders,
  };
  res.writeHead(status, headers);
  res.end(body);
}

function sendText(res, status, text, extraHeaders = {}) {
  const headers = {
    "Content-Type": "text/plain; charset=utf-8",
    "Cache-Control": "no-store",
    "Content-Length": Buffer.byteLength(text),
    ...extraHeaders,
  };
  res.writeHead(status, headers);
  res.end(text);
}

// ---------------------------------------------------------------------------
// Neon Auth (proxy)
// ---------------------------------------------------------------------------

const ERROR_MESSAGES = {
  EMAIL_NOT_VERIFIED: "Seu e-mail ainda não foi verificado. Enviamos um código para você.",
  INVALID_EMAIL_OR_PASSWORD: "E-mail ou senha incorretos. Confira e tente novamente.",
  USER_ALREADY_EXISTS: "Já existe uma conta com este e-mail. Faça login para continuar.",
  USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL: "Já existe uma conta com este e-mail. Faça login para continuar.",
  PASSWORD_TOO_SHORT: "A senha é muito curta. Use pelo menos 8 caracteres.",
  PASSWORD_TOO_LONG: "A senha é muito longa. Escolha uma senha menor.",
  INVALID_OTP: "Código inválido ou expirado. Confira os dígitos e tente novamente.",
  OTP_EXPIRED: "O código expirou. Solicite um novo código.",
  TOO_MANY_ATTEMPTS: "Muitas tentativas. Aguarde alguns minutos antes de tentar novamente.",
  TOO_MANY_REQUESTS: "Muitas tentativas em pouco tempo. Aguarde alguns instantes.",
  VALIDATION_ERROR: "Confira os dados informados e tente novamente.",
  INVALID_EMAIL: "Informe um e-mail válido.",
  MISSING_OR_NULL_ORIGIN: "Não foi possível validar a origem da solicitação.",
};

function mapUser(raw) {
  return {
    id: String(raw.id),
    name: String(raw.name ?? ""),
    email: String(raw.email ?? ""),
  };
}

async function authCall(method, authPath, { body, cookies } = {}) {
  const headers = { Accept: "application/json", Origin: AUTH_ORIGIN };
  if (body !== undefined) headers["Content-Type"] = "application/json";
  const cookieHeader = cookies && cookies.length ? cookieListToHeader(cookies) : "";
  if (cookieHeader) headers.Cookie = cookieHeader;

  try {
    const res = await fetch(`${AUTH_BASE_URL}${authPath}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      redirect: "manual",
    });
    const text = await res.text();
    let data = null;
    try {
      data = text ? JSON.parse(text) : null;
    } catch {
      data = null;
    }
    const setCookies =
      typeof res.headers.getSetCookie === "function" ? res.headers.getSetCookie() : [];
    return { status: res.status, ok: res.ok, data, setCookies };
  } catch (error) {
    console.warn(`[web] falha de rede em auth ${method} ${authPath}:`, error?.message);
    return { status: 0, ok: false, data: null, setCookies: [] };
  }
}

function mergeSetCookies(existing, setCookies) {
  const map = new Map((existing || []).map((c) => [c.name, c.value]));
  for (const raw of setCookies || []) {
    if (typeof raw !== "string") continue;
    const first = raw.split(";")[0];
    const idx = first.indexOf("=");
    if (idx <= 0) continue;
    const name = first.slice(0, idx).trim();
    const value = first.slice(idx + 1).trim();
    const attrs = raw.slice(first.length).toLowerCase();
    const maxAgeMatch = attrs.match(/max-age=(-?\d+)/);
    if (maxAgeMatch && Number(maxAgeMatch[1]) <= 0) {
      map.delete(name);
      continue;
    }
    if (!value) {
      map.delete(name);
      continue;
    }
    if (!/^[A-Za-z0-9_.-]+$/.test(name) || /[;\r\n\0]/.test(value)) continue;
    map.set(name, value);
  }
  return Array.from(map, ([name, value]) => ({ name, value }));
}

function describeError(res) {
  if (res.status === 0) {
    return {
      error: "Não foi possível conectar ao servidor. Verifique sua internet e tente novamente.",
      code: "NETWORK",
    };
  }
  const code = typeof res.data?.code === "string" ? res.data.code : undefined;
  if (code && ERROR_MESSAGES[code]) return { error: ERROR_MESSAGES[code], code };
  if (res.status === 429) {
    return { error: ERROR_MESSAGES.TOO_MANY_REQUESTS, code: "TOO_MANY_REQUESTS" };
  }
  if (res.status >= 500) {
    return { error: "O serviço de contas está instável. Tente novamente em instantes.", code };
  }
  return { error: "Não foi possível concluir a operação. Tente novamente.", code };
}

// ---------------------------------------------------------------------------
// API (Neon Function) + cache de JWT por sessão
// ---------------------------------------------------------------------------

const tokenCache = new Map(); // hash(cookie) -> { token, fetchedAt }

function tokenCacheKey(cookies) {
  return createHash("sha256").update(cookieListToHeader(cookies)).digest("hex");
}

function clearTokenCache(cookies) {
  if (!cookies || !cookies.length) return;
  tokenCache.delete(tokenCacheKey(cookies));
}

async function getAccessToken(cookies, forceRefresh = false) {
  if (!cookies || !cookies.length) return null;
  const key = tokenCacheKey(cookies);
  const now = Date.now();
  const cached = tokenCache.get(key);
  if (!forceRefresh && cached && now - cached.fetchedAt < TOKEN_TTL_MS) {
    return cached.token;
  }

  const res = await authCall("GET", "/token", { cookies });
  if (!res.ok || typeof res.data?.token !== "string") {
    tokenCache.delete(key);
    return null;
  }
  if (tokenCache.size >= 1000) {
    const oldest = tokenCache.keys().next().value;
    if (oldest !== undefined) tokenCache.delete(oldest);
  }
  tokenCache.set(key, { token: res.data.token, fetchedAt: now });
  return res.data.token;
}

async function apiRequest(cookies, method, apiPath, body) {
  for (let attempt = 0; attempt < 2; attempt++) {
    const token = await getAccessToken(cookies, attempt > 0);
    if (!token) {
      return {
        ok: false,
        code: "UNAUTHENTICATED",
        error: "Sua sessão expirou. Entre novamente para continuar.",
      };
    }

    let res;
    try {
      const headers = { Authorization: `Bearer ${token}`, Accept: "application/json" };
      if (body !== undefined) headers["Content-Type"] = "application/json";
      res = await fetch(`${API_BASE_URL}${apiPath}`, {
        method,
        headers,
        body: body !== undefined ? JSON.stringify(body) : undefined,
      });
    } catch (error) {
      console.warn(`[web] falha de rede em api ${method} ${apiPath}:`, error?.message);
      return {
        ok: false,
        code: "NETWORK",
        error: "Sem conexão com o servidor. Verifique sua internet e tente novamente.",
      };
    }

    let data = null;
    try {
      const text = await res.text();
      data = text ? JSON.parse(text) : null;
    } catch {
      data = null;
    }

    if (res.status === 401 && attempt === 0) continue;
    if (res.status === 401) {
      return {
        ok: false,
        code: "UNAUTHENTICATED",
        error: "Sua sessão expirou. Entre novamente para continuar.",
      };
    }
    if (!res.ok) {
      const message =
        typeof data?.error === "string" && data.error.length < 200
          ? data.error
          : "Não foi possível concluir a operação. Tente novamente.";
      return { ok: false, code: String(res.status), error: message };
    }
    return { ok: true, data: data ?? null };
  }

  return {
    ok: false,
    code: "UNAUTHENTICATED",
    error: "Sua sessão expirou. Entre novamente para continuar.",
  };
}

// ---------------------------------------------------------------------------
// Handlers de autenticação (mesmas respostas do AuthService do Electron)
// ---------------------------------------------------------------------------

async function getSessionUser(cookies) {
  if (!cookies || !cookies.length) return null;
  const res = await authCall("GET", "/get-session", { cookies });
  if (!res.ok) return null;
  const user = res.data?.user;
  return user && user.id ? mapUser(user) : null;
}

function withCookies(res, setCookieHeaders) {
  if (setCookieHeaders && setCookieHeaders.length) {
    res.setHeader("Set-Cookie", setCookieHeaders);
  }
}

async function handleAuth(req, res, pathname, body) {
  const existing = readSession(req);
  const secure = isSecureRequest(req);
  const setCookies = [];
  if (existing) setCookies.push(sessionCookieHeader(existing, req));
  const respond = (payload, overrideCookies) => {
    withCookies(res, overrideCookies || setCookies);
    sendJson(res, 200, payload);
    return true;
  };

  if (pathname === "/web/auth/session" && req.method === "GET") {
    const user = await getSessionUser(existing);
    if (!user && existing) {
      // Sessão expirada/inválida: limpa o cookie do navegador.
      withCookies(res, [clearSessionCookieHeader(req)]);
      sendJson(res, 200, { ok: true, data: { user: null } });
      return true;
    }
    return respond({ ok: true, data: { user: user ?? null } }, []);
  }

  if (req.method !== "POST") return null;

  if (pathname === "/web/auth/sign-up") {
    if (
      !body ||
      typeof body.name !== "string" ||
      typeof body.email !== "string" ||
      typeof body.password !== "string"
    ) {
      return respond({ ok: false, error: "Dados inválidos." }, []);
    }
    const email = body.email.trim();
    const r = await authCall("POST", "/sign-up/email", {
      body: { name: body.name, email, password: body.password },
      cookies: existing,
    });
    if (!r.ok) {
      const err = describeError(r);
      if (err.code === "EMAIL_NOT_VERIFIED") {
        return respond({ ok: true, data: { status: "verification_required", email } }, []);
      }
      return respond({ ok: false, ...err }, []);
    }
    const merged = mergeSetCookies(existing, r.setCookies);
    const user = await getSessionUser(merged);
    if (user) {
      return respond(
        { ok: true, data: { status: "authenticated", user } },
        [sessionCookieHeader(merged, req)],
      );
    }
    return respond({ ok: true, data: { status: "verification_required", email } }, []);
  }

  if (pathname === "/web/auth/verify-email") {
    if (!body || typeof body.email !== "string" || typeof body.code !== "string") {
      return respond({ ok: false, error: "Dados inválidos." }, []);
    }
    const r = await authCall("POST", "/email-otp/verify-email", {
      body: { email: body.email.trim(), otp: body.code.trim() },
      cookies: existing,
    });
    if (!r.ok) return respond({ ok: false, ...describeError(r) }, []);
    const merged = mergeSetCookies(existing, r.setCookies);
    const user = await getSessionUser(merged);
    if (user) {
      clearTokenCache(existing);
      return respond(
        { ok: true, data: { status: "authenticated", user } },
        [sessionCookieHeader(merged, req)],
      );
    }
    return respond({ ok: true, data: { status: "verified_no_session" } }, []);
  }

  if (pathname === "/web/auth/resend-verification") {
    if (!body || typeof body.email !== "string") {
      return respond({ ok: false, error: "Dados inválidos." }, []);
    }
    const r = await authCall("POST", "/email-otp/send-verification-otp", {
      body: { email: body.email.trim(), type: "email-verification" },
      cookies: existing,
    });
    if (!r.ok) return respond({ ok: false, ...describeError(r) }, []);
    return respond({ ok: true, data: { sent: true } }, []);
  }

  if (pathname === "/web/auth/sign-in") {
    if (!body || typeof body.email !== "string" || typeof body.password !== "string") {
      return respond({ ok: false, error: "Dados inválidos." }, []);
    }
    const r = await authCall("POST", "/sign-in/email", {
      body: { email: body.email.trim(), password: body.password },
      cookies: existing,
    });
    clearTokenCache(existing);
    if (!r.ok) {
      const err = describeError(r);
      if (err.code === "EMAIL_NOT_VERIFIED") {
        return respond({
          ok: false,
          code: "EMAIL_NOT_VERIFIED",
          error: "Confirme seu e-mail para entrar. Enviamos um código de verificação para você.",
        }, []);
      }
      return respond({ ok: false, ...err }, []);
    }
    const merged = mergeSetCookies(existing, r.setCookies);
    const user = r.data?.user ? mapUser(r.data.user) : await getSessionUser(merged);
    if (!user) {
      return respond({ ok: false, error: "Não foi possível iniciar sua sessão. Tente novamente." }, []);
    }
    return respond(
      { ok: true, data: { status: "authenticated", user } },
      [sessionCookieHeader(merged, req)],
    );
  }

  if (pathname === "/web/auth/sign-out") {
    if (existing && existing.length) {
      await authCall("POST", "/sign-out", { cookies: existing });
      clearTokenCache(existing);
    }
    withCookies(res, [clearSessionCookieHeader(req)]);
    sendJson(res, 200, { ok: true, data: { done: true } });
    return true;
  }

  if (pathname === "/web/auth/request-password-reset") {
    if (!body || typeof body.email !== "string") {
      return respond({ ok: false, error: "Dados inválidos." }, []);
    }
    const r = await authCall("POST", "/email-otp/send-verification-otp", {
      body: { email: body.email.trim(), type: "forget-password" },
      cookies: existing,
    });
    if (!r.ok) return respond({ ok: false, ...describeError(r) }, []);
    return respond({ ok: true, data: { sent: true } }, []);
  }

  if (pathname === "/web/auth/reset-password") {
    if (
      !body ||
      typeof body.email !== "string" ||
      typeof body.code !== "string" ||
      typeof body.password !== "string"
    ) {
      return respond({ ok: false, error: "Dados inválidos." }, []);
    }
    const r = await authCall("POST", "/email-otp/reset-password", {
      body: { email: body.email.trim(), otp: body.code.trim(), password: body.password },
      cookies: existing,
    });
    if (!r.ok) return respond({ ok: false, ...describeError(r) }, []);
    return respond({ ok: true, data: { reset: true } }, []);
  }

  return null;
}

// ---------------------------------------------------------------------------
// Handlers de dados (mesmas respostas do registerIpc do Electron)
// ---------------------------------------------------------------------------

const isNonEmptyString = (value) => typeof value === "string" && value.length > 0 && value.length <= 200;

async function handleData(req, res, pathname, body) {
  if (req.method !== "POST") return null;
  const cookies = readSession(req);
  const unauthenticated = {
    ok: false,
    code: "UNAUTHENTICATED",
    error: "Sua sessão expirou. Entre novamente para continuar.",
  };
  if (!cookies || !cookies.length) {
    sendJson(res, 200, unauthenticated);
    return true;
  }

  const respond = (payload) => sendJson(res, 200, payload);
  const input = body?.input;
  const id = body?.id;

  switch (pathname) {
    case "/web/data/load": {
      return respond(await apiRequest(cookies, "GET", "/api/data")), true;
    }
    case "/web/data/update-profile": {
      if (!input || typeof input.monthlyGoal !== "number" || !Number.isFinite(input.monthlyGoal)) {
        return respond({ ok: false, error: "Informe um valor válido." }), true;
      }
      const r = await apiRequest(cookies, "PATCH", "/api/me", { monthlyGoal: input.monthlyGoal });
      return respond(r.ok ? { ok: true, data: r.data?.profile } : r), true;
    }
    case "/web/data/create-goal": {
      if (!input || typeof input !== "object" || Array.isArray(input)) {
        return respond({ ok: false, error: "Dados inválidos." }), true;
      }
      const r = await apiRequest(cookies, "POST", "/api/goals", input);
      return respond(r.ok ? { ok: true, data: r.data?.goal } : r), true;
    }
    case "/web/data/update-goal": {
      if (!isNonEmptyString(id)) return respond({ ok: false, error: "Objetivo não encontrado." }), true;
      const r = await apiRequest(cookies, "PATCH", `/api/goals/${encodeURIComponent(id)}`, input ?? {});
      return respond(r.ok ? { ok: true, data: r.data?.goal } : r), true;
    }
    case "/web/data/delete-goal": {
      if (!isNonEmptyString(id)) return respond({ ok: false, error: "Objetivo não encontrado." }), true;
      const r = await apiRequest(cookies, "DELETE", `/api/goals/${encodeURIComponent(id)}`);
      return respond(r.ok ? { ok: true, data: { deleted: true } } : r), true;
    }
    case "/web/data/create-transaction": {
      if (!input || typeof input !== "object" || Array.isArray(input)) {
        return respond({ ok: false, error: "Dados inválidos." }), true;
      }
      const r = await apiRequest(cookies, "POST", "/api/transactions", input);
      return respond(r.ok ? { ok: true, data: r.data?.transaction } : r), true;
    }
    case "/web/data/delete-transaction": {
      if (!isNonEmptyString(id)) return respond({ ok: false, error: "Movimentação não encontrada." }), true;
      const r = await apiRequest(cookies, "DELETE", `/api/transactions/${encodeURIComponent(id)}`);
      return respond(r.ok ? { ok: true, data: { deleted: true } } : r), true;
    }
    case "/web/data/create-investment": {
      if (!input || typeof input !== "object" || Array.isArray(input)) {
        return respond({ ok: false, error: "Dados inválidos." }), true;
      }
      const r = await apiRequest(cookies, "POST", "/api/investments", input);
      return respond(r.ok ? { ok: true, data: r.data?.investment } : r), true;
    }
    case "/web/data/update-investment": {
      if (!isNonEmptyString(id)) return respond({ ok: false, error: "Investimento não encontrado." }), true;
      const r = await apiRequest(
        cookies,
        "PATCH",
        `/api/investments/${encodeURIComponent(id)}`,
        input ?? {},
      );
      return respond(r.ok ? { ok: true, data: r.data?.investment } : r), true;
    }
    case "/web/data/delete-investment": {
      if (!isNonEmptyString(id)) return respond({ ok: false, error: "Investimento não encontrado." }), true;
      const r = await apiRequest(cookies, "DELETE", `/api/investments/${encodeURIComponent(id)}`);
      return respond(r.ok ? { ok: true, data: { deleted: true } } : r), true;
    }
    default:
      return null;
  }
}

// ---------------------------------------------------------------------------
// Arquivos estáticos (interface)
// ---------------------------------------------------------------------------

const BRIDGE_TAG = '<script src="/web-bridge.js"></script>';

function injectBridge(html) {
  if (html.includes("/web-bridge.js")) return html;
  if (html.includes("</head>")) return html.replace("</head>", `${BRIDGE_TAG}\n  </head>`);
  return `${BRIDGE_TAG}\n${html}`;
}

function safeStaticPath(pathname) {
  let decoded;
  try {
    decoded = decodeURIComponent(pathname);
  } catch {
    return null;
  }
  if (decoded.includes("\0")) return null;
  const rel = decoded.replace(/^\/+/, "");
  const target = path.resolve(RENDERER_DIR, rel);
  const base = path.resolve(RENDERER_DIR);
  if (target !== base && !target.startsWith(base + path.sep)) return null;
  return target;
}

async function serveStatic(req, res, pathname) {
  if (req.method !== "GET" && req.method !== "HEAD") {
    res.writeHead(405, { Allow: "GET, HEAD", "Content-Type": "text/plain; charset=utf-8" });
    res.end("Method Not Allowed");
    return;
  }

  if (pathname === "/web-bridge.js") {
    try {
      const body = await readFile(BRIDGE_FILE);
      res.writeHead(200, {
        "Content-Type": MIME_TYPES[".js"],
        "Cache-Control": "no-cache",
        "Content-Length": body.length,
        "X-Content-Type-Options": "nosniff",
      });
      res.end(req.method === "HEAD" ? undefined : body);
    } catch {
      sendText(res, 404, "Not Found");
    }
    return;
  }

  const indexFile = path.join(RENDERER_DIR, "index.html");
  let filePath = null;
  let isIndex = false;

  if (pathname === "/" || pathname === "/index.html") {
    filePath = indexFile;
    isIndex = true;
  } else {
    const candidate = safeStaticPath(pathname);
    if (candidate) {
      try {
        const data = await readFile(candidate);
        const ext = path.extname(candidate).toLowerCase();
        const isHashedAsset = pathname.startsWith("/assets/");
        const headers = {
          "Content-Type": MIME_TYPES[ext] || "application/octet-stream",
          "Cache-Control": isHashedAsset ? "public, max-age=31536000, immutable" : "no-cache",
          "Content-Length": data.length,
          "X-Content-Type-Options": "nosniff",
        };
        if (ext === ".html") headers["Referrer-Policy"] = "no-referrer";
        res.writeHead(200, headers);
        res.end(req.method === "HEAD" ? undefined : data);
        return;
      } catch {
        /* tenta fallback da SPA abaixo */
      }
    }

    const ext = path.extname(pathname);
    if (ext && ext !== ".html") {
      sendText(res, 404, "Not Found");
      return;
    }
    // Rota do app (SPA): devolve o index.html.
    filePath = indexFile;
    isIndex = true;
  }

  try {
    let html = await readFile(filePath, "utf8");
    if (isIndex) html = injectBridge(html);
    const body = Buffer.from(html, "utf8");
    res.writeHead(200, {
      "Content-Type": MIME_TYPES[".html"],
      "Cache-Control": "no-cache",
      "Content-Length": body.length,
      "X-Content-Type-Options": "nosniff",
      "Referrer-Policy": "no-referrer",
      "X-Frame-Options": "DENY",
    });
    res.end(req.method === "HEAD" ? undefined : body);
  } catch (error) {
    console.error("[web] não foi possível ler o index.html:", error?.message);
    sendText(
      res,
      500,
      "Interface não encontrada. Rode `npm run build` antes de iniciar o servidor web.",
    );
  }
}

// ---------------------------------------------------------------------------
// Servidor HTTP
// ---------------------------------------------------------------------------

async function handler(req, res) {
  const started = Date.now();
  let pathname = "/";
  try {
    const url = new URL(req.url || "/", "http://localhost");
    pathname = url.pathname.length > 1 ? url.pathname.replace(/\/+$/, "") : url.pathname;
  } catch {
    sendText(res, 400, "Bad Request");
    return;
  }

  res.on("finish", () => {
    const ms = Date.now() - started;
    if (pathname !== "/health") {
      console.log(`[web] ${res.statusCode} ${req.method} ${pathname} ${ms}ms`);
    }
  });

  try {
    if (pathname === "/health" && (req.method === "GET" || req.method === "HEAD")) {
      sendJson(res, 200, { ok: true, app: "financas-plus-web", version: APP_VERSION });
      return;
    }

    if (pathname === "/web/version" && req.method === "GET") {
      sendJson(res, 200, { version: APP_VERSION });
      return;
    }

    if (pathname.startsWith("/web/auth/")) {
      if (req.method === "POST") {
        if (!sameOrigin(req)) {
          sendJson(res, 403, { ok: false, error: "Origem inválida." });
          return;
        }
        const body = await readJsonBody(req).catch((error) => {
          if (error?.code === "TOO_LARGE") return null;
          return undefined;
        });
        if (body === undefined || body === null) {
          sendJson(res, 200, { ok: false, error: "Dados inválidos." });
          return;
        }
        const handled = await handleAuth(req, res, pathname, body);
        if (!handled && !res.headersSent) sendJson(res, 404, { ok: false, error: "Rota não encontrada." });
        return;
      }
      if (req.method === "GET" && pathname === "/web/auth/session") {
        const handled = await handleAuth(req, res, pathname, undefined);
        if (!handled && !res.headersSent) sendJson(res, 404, { ok: false, error: "Rota não encontrada." });
        return;
      }
      sendJson(res, 405, { ok: false, error: "Método não permitido." });
      return;
    }

    if (pathname.startsWith("/web/data/")) {
      if (req.method !== "POST") {
        sendJson(res, 405, { ok: false, error: "Método não permitido." });
        return;
      }
      if (!sameOrigin(req)) {
        sendJson(res, 403, { ok: false, error: "Origem inválida." });
        return;
      }
      const body = await readJsonBody(req).catch((error) => {
        if (error?.code === "TOO_LARGE") return null;
        return undefined;
      });
      if (body === undefined || body === null) {
        sendJson(res, 200, { ok: false, error: "Dados inválidos." });
        return;
      }
      const handled = await handleData(req, res, pathname, body);
      if (!handled && !res.headersSent) sendJson(res, 404, { ok: false, error: "Rota não encontrada." });
      return;
    }

    await serveStatic(req, res, pathname);
  } catch (error) {
    console.error(`[web] erro inesperado em ${req.method} ${pathname}:`, error);
    if (!res.headersSent) {
      sendText(res, 500, "Erro interno do servidor.");
    } else {
      res.end();
    }
  }
}

const server = http.createServer((req, res) => {
  void handler(req, res);
});

server.listen(PORT, HOST, () => {
  console.log(`[web] Finanças+ web v${APP_VERSION} ouvindo em http://${HOST}:${PORT}`);
  console.log(`[web] interface: ${RENDERER_DIR}`);
});
