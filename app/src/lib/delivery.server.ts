import { first, run } from "./db.server";

export function newToken(n = 22) {
  const abc = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789";
  return Array.from(crypto.getRandomValues(new Uint8Array(n)), (b) => abc[b % abc.length]).join("");
}

export async function ensureTrackToken(orderId: number): Promise<string> {
  const o = await first<{ track_token: string }>("SELECT track_token FROM orders WHERE id = ?", orderId);
  if (o?.track_token) return o.track_token;
  const t = newToken();
  await run("UPDATE orders SET track_token = ? WHERE id = ?", t, orderId);
  return t;
}

