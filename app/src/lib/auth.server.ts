import { deleteCookie, getCookie, setCookie } from "@tanstack/react-start/server";
import { first, run } from "./db.server";

const enc = new TextEncoder();
const ITER = 100000;

function toB64(buf: ArrayBuffer | Uint8Array): string {
  const bytes = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
  let s = "";
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s);
}
function fromB64(s: string): Uint8Array<ArrayBuffer> {
  const bin = atob(s);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

async function derive(password: string, salt: Uint8Array<ArrayBuffer>): Promise<Uint8Array> {
  const key = await crypto.subtle.importKey("raw", enc.encode(password), "PBKDF2", false, [
    "deriveBits",
  ]);
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", salt, iterations: ITER, hash: "SHA-256" },
    key,
    256,
  );
  return new Uint8Array(bits);
}

export async function hashPassword(password: string): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const hash = await derive(password, salt);
  return `${toB64(salt)}:${toB64(hash)}`;
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [s, h] = stored.split(":");
  if (!s || !h) return false;
  const got = await derive(password, fromB64(s));
  const want = fromB64(h);
  if (got.length !== want.length) return false;
  let diff = 0;
  for (let i = 0; i < got.length; i++) diff |= got[i] ^ want[i];
  return diff === 0;
}

async function sha256(s: string): Promise<string> {
  const d = await crypto.subtle.digest("SHA-256", enc.encode(s));
  return toB64(d);
}

function randomToken(): string {
  const b = crypto.getRandomValues(new Uint8Array(32));
  return Array.from(b, (x) => x.toString(16).padStart(2, "0")).join("");
}

export type SessionKind = "customer" | "admin";
const COOKIE: Record<SessionKind, string> = { customer: "sh_s", admin: "sh_a" };
const TTL_DAYS: Record<SessionKind, number> = { customer: 30, admin: 7 };

export async function createSession(kind: SessionKind, userId: number) {
  const token = randomToken();
  const id = await sha256(token);
  const expires = Date.now() + TTL_DAYS[kind] * 86400000;
  await run("INSERT INTO sessions (id, kind, user_id, expires_at) VALUES (?, ?, ?, ?)", id, kind, userId, expires);
  setCookie(COOKIE[kind], token, {
    httpOnly: true,
    secure: true,
    sameSite: "lax",
    path: "/",
    maxAge: TTL_DAYS[kind] * 86400,
  });
}

export async function sessionUserIdFromToken(kind: SessionKind, token: string | undefined | null) {
  if (!token) return null;
  const id = await sha256(token);
  const row = await first<{ user_id: number; expires_at: number }>(
    "SELECT user_id, expires_at FROM sessions WHERE id = ? AND kind = ?",
    id,
    kind,
  );
  if (!row || row.expires_at < Date.now()) return null;
  return row.user_id;
}

export async function sessionUserId(kind: SessionKind): Promise<number | null> {
  return sessionUserIdFromToken(kind, getCookie(COOKIE[kind]));
}

export async function destroySession(kind: SessionKind) {
  const token = getCookie(COOKIE[kind]);
  if (token) await run("DELETE FROM sessions WHERE id = ?", await sha256(token));
  deleteCookie(COOKIE[kind], { path: "/" });
}

export function cookieFromHeader(header: string | null, name: string): string | null {
  if (!header) return null;
  for (const part of header.split(";")) {
    const [k, ...v] = part.trim().split("=");
    if (k === name) return decodeURIComponent(v.join("="));
  }
  return null;
}

export const ADMIN_COOKIE = COOKIE.admin;

// Simple attempt limiter: max 8 failures per key per 15 minutes.
export async function tooManyAttempts(key: string): Promise<boolean> {
  const since = Date.now() - 15 * 60000;
  const r = await first<{ n: number }>(
    "SELECT COUNT(*) AS n FROM login_attempts WHERE key = ? AND at > ?",
    key,
    since,
  );
  return (r?.n ?? 0) >= 8;
}
export async function recordFailure(key: string) {
  await run("INSERT INTO login_attempts (key, at) VALUES (?, ?)", key, Date.now());
}

export type Admin = { id: number; name: string; email: string; role: "owner" | "staff"; active: number };

export async function currentAdmin(): Promise<Admin | null> {
  const id = await sessionUserId("admin");
  if (!id) return null;
  const a = await first<Admin>("SELECT id, name, email, role, active FROM admins WHERE id = ?", id);
  if (!a || !a.active) return null;
  return a;
}

export async function requireAdmin(role?: "owner"): Promise<Admin> {
  const a = await currentAdmin();
  if (!a) throw new Error("not_authorized");
  if (role === "owner" && a.role !== "owner") throw new Error("owner_only");
  return a;
}

export type Customer = { id: number; name: string; email: string; phone: string };

export async function currentCustomer(): Promise<Customer | null> {
  const id = await sessionUserId("customer");
  if (!id) return null;
  return first<Customer>("SELECT id, name, email, phone FROM customers WHERE id = ?", id);
}
