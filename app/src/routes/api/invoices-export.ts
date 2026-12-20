import { createFileRoute } from "@tanstack/react-router";
import { all } from "../../lib/db.server";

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
        const products = await all<{ name: string; category: string; label: string; price: number; sku: string | null; sort: number; psort: number }>(
          "SELECT p.name_ar AS name, p.category, v.label_ar AS label, v.price, v.sku, v.sort, p.sort AS psort FROM variants v JOIN products p ON p.id = v.product_id WHERE p.active = 1 AND v.active = 1 ORDER BY p.sort, p.id, v.sort, v.id",
        );
        return new Response(JSON.stringify({ orders: out, products, now: new Date().toISOString() }), { headers: h });
      },
    },
  },
});
