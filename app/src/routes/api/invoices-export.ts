import { createFileRoute } from "@tanstack/react-router";
import { all, first, run } from "../../lib/db.server";

// Read-only feed of website orders for the Suhail invoice system (Google Apps Script).
// Only the SHA-256 of the access key is stored here; the key itself lives in the script's properties.
const KEY_SHA256 = "c4e0e8486e3e4511d4e6c00bcfd8f52f8b1c50489bc2466dc69f43f042387979";

async function sha256(s: string) {
  const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
}

type O = { id: number; number: string; name: string; phone: string; email: string; zone: string; city: string; address: string;
  subtotal: number; discount: number; discount_code: string; delivery_fee: number; extras_fee: number; total: number;
  payment: string; payment_status: string; status: string; paid_at: string; created_at: string; updated_at: string };
type I = { order_id: number; name: string; variant_label: string; qty: number; price: number; variant_id: number; sku: string | null };

export const Route = createFileRoute("/api/invoices-export")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const url = new URL(request.url);
        const key = request.headers.get("x-export-key") || url.searchParams.get("key") || "";
        const h = { "Content-Type": "application/json", "Cache-Control": "no-store", "X-Robots-Tag": "noindex" };
        if (!key || (await sha256(key)) !== KEY_SHA256) return new Response('{"error":"unauthorized"}', { status: 401, headers: h });
        const since = url.searchParams.get("since") || "1970-01-01 00:00:00";
        const orders = await all<O>(
          "SELECT id, number, name, phone, email, zone, city, address, subtotal, discount, discount_code, delivery_fee, extras_fee, total, payment, payment_status, status, paid_at, created_at, updated_at FROM orders WHERE pay_test = 0 AND updated_at >= ? ORDER BY updated_at LIMIT 500",
          since,
        );
        let items: I[] = [];
        if (orders.length) {
          const ids = orders.map((o) => o.id);
          items = await all<I>(
            `SELECT oi.order_id, oi.name, oi.variant_label, oi.qty, oi.price, oi.variant_id, v.sku FROM order_items oi LEFT JOIN variants v ON v.id = oi.variant_id WHERE oi.order_id IN (${ids.map(() => "?").join(",")}) ORDER BY oi.id`,
            ...ids,
          );
        }
        const out = orders.map((o) => ({ ...o, items: items.filter((i) => i.order_id === o.id) }));
        const products = await all<{ name: string; category: string; label: string; price: number; sku: string | null; sort: number; psort: number; pid: number; vid: number }>(
          "SELECT p.id AS pid, v.id AS vid, p.name_ar AS name, p.category, v.label_ar AS label, v.price, v.stock, v.sku, v.sort, p.sort AS psort FROM variants v JOIN products p ON p.id = v.product_id WHERE p.active = 1 AND v.active = 1 ORDER BY p.sort, p.id, v.sort, v.id",
        );
        return new Response(JSON.stringify({ orders: out, products, now: new Date().toISOString() }), { headers: h });
      },
      // Product edits made in the invoice system: rename, hide, price, create (hidden until it gets a photo).
      POST: async ({ request }) => {
        const h = { "Content-Type": "application/json", "Cache-Control": "no-store" };
        const key = request.headers.get("x-export-key") || "";
        if (!key || (await sha256(key)) !== KEY_SHA256) return new Response('{"error":"unauthorized"}', { status: 401, headers: h });
        const b = (await request.json().catch(() => null)) as Record<string, unknown> | null;
        const ok = (x: unknown) => new Response(JSON.stringify({ ok: true, ...(x as object) }), { headers: h });
        const bad = (m: string) => new Response(JSON.stringify({ ok: false, error: m }), { status: 400, headers: h });
        if (!b || typeof b.op !== "string") return bad("op");
        const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : NaN);
        const str = (v: unknown) => (typeof v === "string" ? v.trim().slice(0, 200) : "");
        if (b.op === "rename") {
          const pid = num(b.pid), name = str(b.name_ar);
          if (!(pid > 0) || !name) return bad("args");
          await run("UPDATE products SET name_ar = ? WHERE id = ?", name, pid);
          return ok({});
        }
        if (b.op === "hide") {
          const pid = num(b.pid), vid = num(b.vid);
          if (pid > 0) await run("UPDATE products SET active = 0 WHERE id = ?", pid);
          else if (vid > 0) await run("UPDATE variants SET active = 0 WHERE id = ?", vid);
          else return bad("args");
          return ok({});
        }
        if (b.op === "price") {
          const vid = num(b.vid), price = num(b.price);
          if (!(vid > 0) || !(price >= 0)) return bad("args");
          await run("UPDATE variants SET price = ? WHERE id = ?", Math.round(price * 100) / 100, vid);
          return ok({});
        }
        if (b.op === "stock") {
          const items = Array.isArray(b.items) ? (b.items as Record<string, unknown>[]).slice(0, 300) : [];
          let n = 0;
          for (const it of items) {
            const vid = num(it.vid), st = num(it.stock);
            if (!(vid > 0) || !(st >= 0)) continue;
            await run("UPDATE variants SET stock = ? WHERE id = ?", Math.floor(st), vid);
            n++;
          }
          return ok({ updated: n });
        }
        if (b.op === "create") {
          const name = str(b.name_ar), cat = ["honey", "special", "beauty"].includes(str(b.category)) ? str(b.category) : "special";
          const vs = Array.isArray(b.variants) ? (b.variants as Record<string, unknown>[]).slice(0, 6) : [];
          if (!name || !vs.length) return bad("args");
          const slug = "p-" + Date.now().toString(36);
          const mx = await first<{ s: number }>("SELECT COALESCE(MAX(sort), 0) AS s FROM products");
          await run("INSERT INTO products (slug, category, name_ar, name_en, image, active, sort) VALUES (?,?,?,?,?,0,?)", slug, cat, name, name, "", (mx?.s ?? 0) + 1);
          const p = await first<{ id: number }>("SELECT id FROM products WHERE slug = ?", slug);
          if (!p) return bad("insert");
          const out: { label_ar: string; vid: number; sku: string }[] = [];
          for (let i = 0; i < vs.length; i++) {
            const la = str(vs[i].label_ar), le = str(vs[i].label_en) || la, pr = num(vs[i].price);
            const sku = (slug + "-" + (le || String(i))).toUpperCase().replace(/[^A-Z0-9]+/g, "-");
            await run("INSERT INTO variants (product_id, label_ar, label_en, price, stock, sku, sort, active) VALUES (?,?,?,?,0,?,?,1)", p.id, la, le, pr >= 0 ? pr : 0, sku, i + 1);
            const v = await first<{ id: number }>("SELECT id FROM variants WHERE sku = ?", sku);
            out.push({ label_ar: la, vid: v?.id ?? 0, sku });
          }
          return ok({ pid: p.id, slug, variants: out });
        }
        return bad("op");
      },
    },
  },
});
