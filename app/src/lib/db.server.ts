import type { D1Database } from "@cloudflare/workers-types";
import { bindings } from "./bindings.server";
import { DEFAULT_SETTINGS, type Product, type StoreSettings, type Variant } from "./site";

export function db(): D1Database {
  const d = bindings().DB;
  if (!d) throw new Error("Database is not configured");
  return d;
}

export async function all<T>(sql: string, ...params: unknown[]): Promise<T[]> {
  const r = await db()
    .prepare(sql)
    .bind(...params)
    .all<T>();
  return (r.results ?? []) as T[];
}

export async function first<T>(sql: string, ...params: unknown[]): Promise<T | null> {
  const r = await db()
    .prepare(sql)
    .bind(...params)
    .first<T>();
  return (r ?? null) as T | null;
}

export async function run(sql: string, ...params: unknown[]) {
  return db()
    .prepare(sql)
    .bind(...params)
    .run();
}

export async function getSettings(): Promise<StoreSettings> {
  const row = await first<{ value: string }>("SELECT value FROM settings WHERE key = 'store'");
  if (!row) return { ...DEFAULT_SETTINGS };
  try {
    return { ...DEFAULT_SETTINGS, ...(JSON.parse(row.value) as Partial<StoreSettings>) };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export async function saveSettings(s: StoreSettings) {
  await run(
    "INSERT INTO settings (key, value) VALUES ('store', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value",
    JSON.stringify(s),
  );
}

type ProductRow = Omit<Product, "variants">;

export async function attachVariants(rows: ProductRow[], includeInactive = false): Promise<Product[]> {
  if (!rows.length) return [];
  const ids = rows.map((r) => r.id);
  const marks = ids.map(() => "?").join(",");
  const variants = await all<Variant>(
    `SELECT * FROM variants WHERE product_id IN (${marks}) ${includeInactive ? "" : "AND active = 1"} ORDER BY sort, id`,
    ...ids,
  );
  return rows.map((r) => ({ ...r, variants: variants.filter((v) => v.product_id === r.id) }));
}

export function normPhone(p: string): string {
  return p.replace(/\D/g, "").slice(-8);
}


// ---------- secrets (never sent to the browser) ----------
export type Secrets = {
  mfToken: string; // MyFatoorah live API key
  mfCountry: "QAT" | "KWT" | "SAU" | "ARE" | "BHR" | "OMN";
  resendKey: string; // Resend API key for order emails
  notifyEmail: string; // where new-order emails go
};
export const DEFAULT_SECRETS: Secrets = { mfToken: "", mfCountry: "QAT", resendKey: "", notifyEmail: "" };

export async function getSecrets(): Promise<Secrets> {
  const row = await first<{ value: string }>("SELECT value FROM settings WHERE key = 'secrets'");
  if (!row) return { ...DEFAULT_SECRETS };
  try {
    return { ...DEFAULT_SECRETS, ...(JSON.parse(row.value) as Partial<Secrets>) };
  } catch {
    return { ...DEFAULT_SECRETS };
  }
}

export async function saveSecrets(s: Secrets) {
  await run(
    "INSERT INTO settings (key, value) VALUES ('secrets', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value",
    JSON.stringify(s),
  );
}
