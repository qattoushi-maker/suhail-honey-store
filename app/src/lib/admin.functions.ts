import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import {
  createSession,
  currentAdmin,
  destroySession,
  hashPassword,
  recordFailure,
  requireAdmin,
  tooManyAttempts,
  verifyPassword,
} from "./auth.server";
import { all, attachVariants, first, getSettings, run, saveSettings, getSecrets, saveSecrets } from "./db.server";
import { notifyOwner } from "./notify.server";
import { createInvoice, mfConfig } from "./payments.server";
import { ORDER_STATUSES, SITE_URL, type Product, type StoreSettings } from "./site";

type ProductRow = Omit<Product, "variants">;
const Email = z.string().trim().toLowerCase().email().max(120);

// ---------- access ----------
export const adminStatus = createServerFn({ method: "GET" }).handler(async () => {
  const n = await first<{ n: number }>("SELECT COUNT(*) AS n FROM admins");
  const admin = await currentAdmin();
  return { needsSetup: (n?.n ?? 0) === 0, admin };
});

export const adminSetup = createServerFn({ method: "POST" })
  .inputValidator(z.object({ name: z.string().trim().min(2).max(80), email: Email, password: z.string().min(10).max(100) }))
  .handler(async ({ data }) => {
    const n = await first<{ n: number }>("SELECT COUNT(*) AS n FROM admins");
    if ((n?.n ?? 0) > 0) return { ok: false, error: "exists" };
    const pass = await hashPassword(data.password);
    const r = await run("INSERT INTO admins (name, email, pass, role) VALUES (?, ?, ?, 'owner')", data.name, data.email, pass);
    await createSession("admin", Number(r.meta.last_row_id));
    return { ok: true, error: "" };
  });

export const adminLogin = createServerFn({ method: "POST" })
  .inputValidator(z.object({ email: Email, password: z.string().min(1).max(100) }))
  .handler(async ({ data }) => {
    const key = `a:${data.email}`;
    if (await tooManyAttempts(key)) return { ok: false, error: "too_many" };
    const a = await first<{ id: number; pass: string; active: number }>("SELECT id, pass, active FROM admins WHERE email = ?", data.email);
    if (!a || !a.active || !(await verifyPassword(data.password, a.pass))) {
      await recordFailure(key);
      return { ok: false, error: "wrong" };
    }
    await createSession("admin", a.id);
    return { ok: true, error: "" };
  });

export const adminLogout = createServerFn({ method: "POST" }).handler(async () => {
  await destroySession("admin");
  return { ok: true };
});

export const adminChangePassword = createServerFn({ method: "POST" })
  .inputValidator(z.object({ current: z.string().min(1).max(100), next: z.string().min(10).max(100) }))
  .handler(async ({ data }) => {
    const a = await requireAdmin();
    const row = await first<{ pass: string }>("SELECT pass FROM admins WHERE id = ?", a.id);
    if (!row || !(await verifyPassword(data.current, row.pass))) return { ok: false, error: "wrong" };
    await run("UPDATE admins SET pass = ? WHERE id = ?", await hashPassword(data.next), a.id);
    return { ok: true, error: "" };
  });

// ---------- dashboard ----------
export const adminDashboard = createServerFn({ method: "GET" }).handler(async () => {
  await requireAdmin();
  const s = await getSettings();
  const sum = async (days: number) =>
    first<{ revenue: number; orders: number }>(
      `SELECT COALESCE(SUM(total),0) AS revenue, COUNT(*) AS orders FROM orders
       WHERE status NOT IN ('cancelled','returned') AND pay_test = 0 AND NOT (payment IN ('card','link') AND payment_status != 'paid') AND created_at >= datetime('now', ?)`,
      `-${days} days`,
    );
  const [today, week, month] = await Promise.all([sum(1), sum(7), sum(30)]);
  const byStatus = await all<{ status: string; n: number }>("SELECT status, COUNT(*) AS n FROM orders GROUP BY status");
  const daily = await all<{ day: string; revenue: number; orders: number }>(
    `SELECT date(created_at) AS day, SUM(total) AS revenue, COUNT(*) AS orders FROM orders
     WHERE status NOT IN ('cancelled','returned') AND pay_test = 0 AND NOT (payment IN ('card','link') AND payment_status != 'paid') AND created_at >= datetime('now','-30 days')
     GROUP BY date(created_at) ORDER BY day`,
  );
  const top = await all<{ name: string; qty: number; revenue: number }>(
    `SELECT i.name, SUM(i.qty) AS qty, SUM(i.qty * i.price) AS revenue FROM order_items i JOIN orders o ON o.id = i.order_id
     WHERE i.variant_id > 0 AND o.status NOT IN ('cancelled','returned') AND o.pay_test = 0 AND NOT (o.payment IN ('card','link') AND o.payment_status != 'paid') GROUP BY i.product_id ORDER BY qty DESC LIMIT 6`,
  );
  const low = await all<{ id: number; name_ar: string; name_en: string; label_ar: string; label_en: string; stock: number }>(
    `SELECT v.id, p.name_ar, p.name_en, v.label_ar, v.label_en, v.stock FROM variants v JOIN products p ON p.id = v.product_id
     WHERE v.active = 1 AND p.active = 1 AND v.stock <= ? ORDER BY v.stock, p.sort`,
    s.lowStock,
  );
  const openMessages = await first<{ n: number }>("SELECT COUNT(*) AS n FROM messages WHERE status = 'open'");
  const customers = await first<{ n: number }>("SELECT COUNT(*) AS n FROM customers");
  return { today, week, month, byStatus, daily, top, low, openMessages: openMessages?.n ?? 0, customers: customers?.n ?? 0, lowStock: s.lowStock };
});

// ---------- products & stock ----------
export const adminProducts = createServerFn({ method: "GET" }).handler(async () => {
  await requireAdmin();
  const rows = await all<ProductRow>("SELECT * FROM products WHERE COALESCE(deleted, 0) = 0 ORDER BY category, sort, id");
  return attachVariants(rows, true);
});

const VariantInput = z.object({
  id: z.number().int().optional(),
  label_ar: z.string().trim().min(1).max(40),
  label_en: z.string().trim().min(1).max(40),
  price: z.number().min(0).max(100000),
  compare_at: z.number().min(0).max(100000).nullable().default(null),
  stock: z.number().int().min(0).max(100000),
  sku: z.string().max(40).default(""),
  active: z.boolean().default(true),
});

export const adminSaveProduct = createServerFn({ method: "POST" })
  .inputValidator(
    z.object({
      id: z.number().int().optional(),
      slug: z.string().trim().toLowerCase().regex(/^[a-z0-9-]{2,60}$/),
      category: z.enum(["honey", "beauty", "special"]),
      name_ar: z.string().trim().min(1).max(120),
      name_en: z.string().trim().min(1).max(120),
      desc_ar: z.string().max(3000).default(""),
      desc_en: z.string().max(3000).default(""),
      image: z.string().max(300).default(""),
      gallery: z.string().max(2000).default(""),
      tags: z.string().max(200).default(""),
      featured: z.boolean().default(false),
      active: z.boolean().default(true),
      sort: z.number().int().default(0),
      variants: z.array(VariantInput).min(1).max(12),
    }),
  )
  .handler(async ({ data }) => {
    const admin = await requireAdmin();
    const clash = await first<{ id: number }>("SELECT id FROM products WHERE slug = ?", data.slug);
    if (clash && clash.id !== data.id) return { ok: false, error: "slug_taken", id: 0 };
    let id = data.id ?? 0;
    if (id) {
      await run(
        `UPDATE products SET slug=?, category=?, name_ar=?, name_en=?, desc_ar=?, desc_en=?, image=?, gallery=?, tags=?, featured=?, active=?, sort=? WHERE id=?`,
        data.slug, data.category, data.name_ar, data.name_en, data.desc_ar, data.desc_en, data.image, data.gallery, data.tags,
        data.featured ? 1 : 0, data.active ? 1 : 0, data.sort, id,
      );
    } else {
      const r = await run(
        `INSERT INTO products (slug, category, name_ar, name_en, desc_ar, desc_en, image, gallery, tags, featured, active, sort) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`,
        data.slug, data.category, data.name_ar, data.name_en, data.desc_ar, data.desc_en, data.image, data.gallery, data.tags,
        data.featured ? 1 : 0, data.active ? 1 : 0, data.sort,
      );
      id = Number(r.meta.last_row_id);
    }
    let i = 0;
    for (const v of data.variants) {
      i++;
      if (v.id) {
        const old = await first<{ stock: number; product_id: number }>("SELECT stock, product_id FROM variants WHERE id = ?", v.id);
        if (!old || old.product_id !== id) continue;
        await run(
          `UPDATE variants SET label_ar=?, label_en=?, price=?, compare_at=?, stock=?, sku=?, active=?, sort=? WHERE id=?`,
          v.label_ar, v.label_en, v.price, v.compare_at, v.stock, v.sku, v.active ? 1 : 0, i, v.id,
        );
        if (old.stock !== v.stock) {
          await run("INSERT INTO stock_moves (variant_id, delta, reason, ref, by_name) VALUES (?, ?, 'edit', '', ?)", v.id, v.stock - old.stock, admin.name);
        }
      } else {
        const r = await run(
          `INSERT INTO variants (product_id, label_ar, label_en, price, compare_at, stock, sku, active, sort) VALUES (?,?,?,?,?,?,?,?,?)`,
          id, v.label_ar, v.label_en, v.price, v.compare_at, v.stock, v.sku, v.active ? 1 : 0, i,
        );
        if (v.stock) {
          await run("INSERT INTO stock_moves (variant_id, delta, reason, ref, by_name) VALUES (?, ?, 'new', '', ?)", Number(r.meta.last_row_id), v.stock, admin.name);
        }
      }
    }
    return { ok: true, error: "", id };
  });

export const adminAdjustStock = createServerFn({ method: "POST" })
  .inputValidator(
    z.object({
      variantId: z.number().int().positive(),
      delta: z.number().int().min(-100000).max(100000),
      reason: z.enum(["restock", "damage", "count", "return", "other"]),
      note: z.string().max(200).default(""),
    }),
  )
  .handler(async ({ data }) => {
    const admin = await requireAdmin();
    const v = await first<{ stock: number }>("SELECT stock FROM variants WHERE id = ?", data.variantId);
    if (!v) return { ok: false, stock: 0 };
    const next = Math.max(0, v.stock + data.delta);
    await run("UPDATE variants SET stock = ? WHERE id = ?", next, data.variantId);
    await run(
      "INSERT INTO stock_moves (variant_id, delta, reason, ref, by_name) VALUES (?, ?, ?, ?, ?)",
      data.variantId, next - v.stock, data.reason, data.note, admin.name,
    );
    return { ok: true, stock: next };
  });

export const adminStockMoves = createServerFn({ method: "GET" }).handler(async () => {
  await requireAdmin();
  return all<{ id: number; delta: number; reason: string; ref: string; by_name: string; at: string; name_ar: string; label_ar: string }>(
    `SELECT m.id, m.delta, m.reason, m.ref, m.by_name, m.at, p.name_ar, v.label_ar FROM stock_moves m
     JOIN variants v ON v.id = m.variant_id JOIN products p ON p.id = v.product_id ORDER BY m.id DESC LIMIT 150`,
  );
});

// ---------- orders ----------
export type AdminOrderRow = {
  id: number; number: string; name: string; phone: string; email: string; zone: string; address: string; slot: string;
  notes: string; gift_wrap: number; gift_message: string; subtotal: number; discount: number; discount_code: string;
  delivery_fee: number; extras_fee: number; total: number; payment: string; payment_status: string; status: string;
  admin_note: string; created_at: string; updated_at: string; customer_id: number | null;
  country: string; city: string; weight_kg: number; currency: string; total_local: number; pay_ref: string; pay_invoice: string; pay_test: number; paid_at: string;
};

export const adminOrders = createServerFn({ method: "POST" })
  .inputValidator(z.object({ status: z.string().max(30).default(""), q: z.string().max(80).default("") }))
  .handler(async ({ data }) => {
    await requireAdmin();
    const where: string[] = [];
    const params: unknown[] = [];
    if (data.status) {
      where.push("status = ?");
      params.push(data.status);
    }
    if (data.q.trim()) {
      const like = `%${data.q.trim()}%`;
      where.push("(number LIKE ? OR name LIKE ? OR phone LIKE ?)");
      params.push(like, like, like);
    }
    return all<AdminOrderRow>(
      `SELECT * FROM orders ${where.length ? "WHERE " + where.join(" AND ") : ""} ORDER BY id DESC LIMIT 200`,
      ...params,
    );
  });

export const adminOrder = createServerFn({ method: "POST" })
  .inputValidator(z.object({ id: z.number().int().optional(), number: z.string().max(30).optional() }))
  .handler(async ({ data }) => {
    await requireAdmin();
    const o = data.id
      ? await first<AdminOrderRow>("SELECT * FROM orders WHERE id = ?", data.id)
      : await first<AdminOrderRow>("SELECT * FROM orders WHERE number = ?", data.number ?? "");
    if (!o) return null;
    const items = await all<{ id: number; variant_id: number; name: string; variant_label: string; qty: number; price: number; gift_group: string }>(
      "SELECT * FROM order_items WHERE order_id = ?",
      o.id,
    );
    const events = await all<{ status: string; note: string; by_name: string; at: string }>(
      "SELECT status, note, by_name, at FROM order_events WHERE order_id = ? ORDER BY id",
      o.id,
    );
    return { order: o, items, events };
  });

export const adminUpdateOrder = createServerFn({ method: "POST" })
  .inputValidator(
    z.object({
      id: z.number().int().positive(),
      status: z.enum(ORDER_STATUSES).optional(),
      payment_status: z.enum(["unpaid", "paid", "refunded"]).optional(),
      admin_note: z.string().max(1000).optional(),
      note: z.string().max(300).default(""),
    }),
  )
  .handler(async ({ data }) => {
    const admin = await requireAdmin();
    const o = await first<AdminOrderRow>("SELECT * FROM orders WHERE id = ?", data.id);
    if (!o) return { ok: false };
    if (data.status && data.status !== o.status) {
      const wasOut = o.status === "cancelled" || o.status === "returned";
      const nowOut = data.status === "cancelled" || data.status === "returned";
      if (!wasOut && nowOut) {
        const items = await all<{ variant_id: number; qty: number }>(
          "SELECT variant_id, qty FROM order_items WHERE order_id = ? AND variant_id > 0",
          o.id,
        );
        for (const it of items) {
          await run("UPDATE variants SET stock = stock + ? WHERE id = ?", it.qty, it.variant_id);
          await run("INSERT INTO stock_moves (variant_id, delta, reason, ref, by_name) VALUES (?, ?, ?, ?, ?)", it.variant_id, it.qty, data.status, o.number, admin.name);
        }
      }
      if (wasOut && !nowOut) {
        const items = await all<{ variant_id: number; qty: number }>(
          "SELECT variant_id, qty FROM order_items WHERE order_id = ? AND variant_id > 0",
          o.id,
        );
        for (const it of items) {
          await run("UPDATE variants SET stock = MAX(0, stock - ?) WHERE id = ?", it.qty, it.variant_id);
          await run("INSERT INTO stock_moves (variant_id, delta, reason, ref, by_name) VALUES (?, ?, 'reopen', ?, ?)", it.variant_id, -it.qty, o.number, admin.name);
        }
      }
      await run("UPDATE orders SET status = ?, updated_at = datetime('now') WHERE id = ?", data.status, o.id);
      await loyaltyOnStatus(o.id, data.status).catch(() => null);
      await run("INSERT INTO order_events (order_id, status, note, by_name) VALUES (?, ?, ?, ?)", o.id, data.status, data.note, admin.name);
      if (data.status === "delivered" && o.payment === "cod" && !data.payment_status) {
        await run("UPDATE orders SET payment_status = 'paid' WHERE id = ?", o.id);
      }
    }
    if (data.payment_status) await run("UPDATE orders SET payment_status = ?, updated_at = datetime('now') WHERE id = ?", data.payment_status, o.id);
    if (data.admin_note !== undefined) await run("UPDATE orders SET admin_note = ? WHERE id = ?", data.admin_note, o.id);
    return { ok: true };
  });

/** Suhail points bookkeeping when an order changes status. */
async function loyaltyOnStatus(orderId: number, status: string) {
  const o = await first<{ customer_id: number | null; subtotal: number; discount: number }>("SELECT customer_id, subtotal, discount FROM orders WHERE id = ?", orderId);
  if (!o?.customer_id) return;
  const s = await getSettings();
  const cfg = s.loyalty ?? { enabled: true, perQar: 1, valuePer100: 5 };
  if (status === "delivered" && cfg.enabled) {
    const pts = Math.floor(Math.max(0, o.subtotal - o.discount) * cfg.perQar);
    if (pts > 0) await run("INSERT OR IGNORE INTO loyalty (customer_id, order_id, points, reason) VALUES (?, ?, ?, 'earn')", o.customer_id, orderId, pts);
  }
  if (status === "cancelled" || status === "returned") {
    // take back points earned on it, give back points spent on it
    await run("DELETE FROM loyalty WHERE order_id = ? AND reason = 'earn'", orderId);
    const spent = await first<{ p: number }>("SELECT -points AS p FROM loyalty WHERE order_id = ? AND reason = 'spend'", orderId);
    if (spent?.p) await run("INSERT OR IGNORE INTO loyalty (customer_id, order_id, points, reason) VALUES (?, ?, ?, 'refund')", o.customer_id, orderId, spent.p);
  }
}

// ---------- customers ----------
export const adminCustomers = createServerFn({ method: "GET" }).handler(async () => {
  await requireAdmin();
  const registered = await all<{ id: number; name: string; email: string; phone: string; created_at: string; orders: number; spent: number }>(
    `SELECT c.id, c.name, c.email, c.phone, c.created_at, COUNT(o.id) AS orders, COALESCE(SUM(CASE WHEN o.status NOT IN ('cancelled','returned') THEN o.total END),0) AS spent
     FROM customers c LEFT JOIN orders o ON o.customer_id = c.id GROUP BY c.id ORDER BY c.id DESC LIMIT 500`,
  );
  const guests = await all<{ name: string; phone: string; orders: number; spent: number; last: string }>(
    `SELECT name, phone, COUNT(*) AS orders, COALESCE(SUM(CASE WHEN status NOT IN ('cancelled','returned') THEN total END),0) AS spent, MAX(created_at) AS last
     FROM orders WHERE customer_id IS NULL GROUP BY phone ORDER BY last DESC LIMIT 500`,
  );
  const subscribers = await all<{ email: string; code: string; source: string; created_at: string }>("SELECT * FROM subscribers ORDER BY created_at DESC LIMIT 5000");
  return { registered, guests, subscribers };
});

// ---------- discounts ----------
export type DiscountRow = { id: number; code: string; kind: string; value: number; min_subtotal: number; max_uses: number; used: number; active: number; expires_at: string; starts_at?: string };

export const adminDiscounts = createServerFn({ method: "GET" }).handler(async () => {
  await requireAdmin();
  return all<DiscountRow>("SELECT * FROM discounts ORDER BY active DESC, id DESC");
});

export const adminSaveDiscount = createServerFn({ method: "POST" })
  .inputValidator(
    z.object({
      id: z.number().int().optional(),
      code: z.string().trim().toUpperCase().regex(/^[A-Z0-9_-]{3,30}$/),
      kind: z.enum(["percent", "fixed"]),
      value: z.number().positive().max(100000),
      min_subtotal: z.number().min(0).default(0),
      max_uses: z.number().int().min(0).default(0),
      active: z.boolean().default(true),
      expires_at: z.string().max(10).default(""),
      starts_at: z.string().max(10).default(""),
    }),
  )
  .handler(async ({ data }) => {
    await requireAdmin("owner");
    const clash = await first<{ id: number }>("SELECT id FROM discounts WHERE code = ?", data.code);
    if (clash && clash.id !== data.id) return { ok: false, error: "code_taken" };
    if (data.id) {
      await run(
        "UPDATE discounts SET code=?, kind=?, value=?, min_subtotal=?, max_uses=?, active=?, expires_at=?, starts_at=? WHERE id=?",
        data.code, data.kind, data.value, data.min_subtotal, data.max_uses, data.active ? 1 : 0, data.expires_at, data.starts_at, data.id,
      );
    } else {
      await run(
        "INSERT INTO discounts (code, kind, value, min_subtotal, max_uses, active, expires_at, starts_at) VALUES (?,?,?,?,?,?,?,?)",
        data.code, data.kind, data.value, data.min_subtotal, data.max_uses, data.active ? 1 : 0, data.expires_at, data.starts_at,
      );
    }
    return { ok: true, error: "" };
  });

// ---------- messages ----------
export const adminMessages = createServerFn({ method: "GET" }).handler(async () => {
  await requireAdmin();
  return all<{ id: number; kind: string; name: string; phone: string; email: string; body: string; status: string; created_at: string }>(
    "SELECT * FROM messages ORDER BY CASE status WHEN 'open' THEN 0 ELSE 1 END, id DESC LIMIT 300",
  );
});

export const adminSetMessage = createServerFn({ method: "POST" })
  .inputValidator(z.object({ id: z.number().int().positive(), status: z.enum(["open", "done"]) }))
  .handler(async ({ data }) => {
    await requireAdmin();
    await run("UPDATE messages SET status = ? WHERE id = ?", data.status, data.id);
    return { ok: true };
  });

// ---------- settings & staff ----------
export const adminGetSettings = createServerFn({ method: "GET" }).handler(async () => {
  await requireAdmin();
  return getSettings();
});

const ZoneInput = z.object({ id: z.string().regex(/^[a-z0-9-]{1,30}$/), ar: z.string().min(1).max(60), en: z.string().min(1).max(60), fee: z.number().min(0).max(1000) });

/** VIP gift boxes: price, name, description and visibility, edited from the Products tab. */
export const adminSaveGiftVip = createServerFn({ method: "POST" })
  .inputValidator(z.object({ vip: z.number().min(0).max(100000), vvip: z.number().min(0).max(100000), vip_custom: z.number().min(0).max(100000).optional(), vvip_custom: z.number().min(0).max(100000).optional(), text: z.object({ vip: z.object({ name_ar: z.string().max(80).optional(), name_en: z.string().max(80).optional(), sub_ar: z.string().max(300).optional(), sub_en: z.string().max(300).optional() }).optional(), vvip: z.object({ name_ar: z.string().max(80).optional(), name_en: z.string().max(80).optional(), sub_ar: z.string().max(300).optional(), sub_en: z.string().max(300).optional() }).optional(), vip_custom: z.object({ name_ar: z.string().max(80).optional(), name_en: z.string().max(80).optional(), sub_ar: z.string().max(300).optional(), sub_en: z.string().max(300).optional() }).optional(), vvip_custom: z.object({ name_ar: z.string().max(80).optional(), name_en: z.string().max(80).optional(), sub_ar: z.string().max(300).optional(), sub_en: z.string().max(300).optional() }).optional() }).optional(), hidden: z.object({ vip: z.boolean().optional(), vvip: z.boolean().optional(), vip_custom: z.boolean().optional(), vvip_custom: z.boolean().optional() }).optional(), contents: z.object({ vip: z.array(z.string().max(80)).max(4).optional(), vvip: z.array(z.string().max(80)).max(4).optional() }).optional() }))
  .handler(async ({ data }) => {
    await requireAdmin();
    const cur = await getSettings();
    await saveSettings({ ...cur, giftVip: data });
    return { ok: true };
  });

export const adminSaveSettings = createServerFn({ method: "POST" })
  .inputValidator(
    z.object({
      whatsapp: z.string().max(20),
      email: z.string().max(120),
      freeDeliveryOver: z.number().min(0).max(100000),
      giftWrapFee: z.number().min(0).max(1000),
      zones: z.array(ZoneInput).min(1).max(30),
      announcement_ar: z.string().max(200),
      announcement_en: z.string().max(200),
      cardPayments: z.boolean(),
      gcc: z.object({
        enabled: z.boolean(),
        freeOver: z.number().min(0).max(100000),
        packagingKg: z.number().min(0).max(20),
        countries: z
          .array(
            z.object({
              id: z.enum(["SA", "AE", "KW", "BH", "OM"]),
              ar: z.string().min(1).max(40),
              en: z.string().min(1).max(40),
              dial: z.string().max(6),
              enabled: z.boolean(),
              base: z.number().min(0).max(5000),
              perKg: z.number().min(0).max(5000),
              days: z.string().max(10),
            }),
          )
          .max(5),
      }),
      hours_ar: z.string().max(120),
      hours_en: z.string().max(120),
      address_ar: z.string().max(200),
      address_en: z.string().max(200),
      comingSoon: z.array(z.enum(["honey", "beauty", "special"])).max(3).default([]),
      homeHidden: z.array(z.enum(["honey", "beauty", "special", "vip"])).max(4).optional(),
      analytics: z.object({ ga4: z.string().trim().max(30).regex(/^(G-[A-Z0-9]{4,20})?$/), metaPixel: z.string().trim().max(20).regex(/^(\d{6,20})?$/) }).optional(),
      loyalty: z.object({ enabled: z.boolean(), perQar: z.number().min(0).max(100), valuePer100: z.number().min(0).max(1000) }).optional(),
      giftVip: z.object({ vip: z.number().min(0).max(100000), vvip: z.number().min(0).max(100000), vip_custom: z.number().min(0).max(100000).optional(), vvip_custom: z.number().min(0).max(100000).optional(), text: z.object({ vip: z.object({ name_ar: z.string().max(80).optional(), name_en: z.string().max(80).optional(), sub_ar: z.string().max(300).optional(), sub_en: z.string().max(300).optional() }).optional(), vvip: z.object({ name_ar: z.string().max(80).optional(), name_en: z.string().max(80).optional(), sub_ar: z.string().max(300).optional(), sub_en: z.string().max(300).optional() }).optional(), vip_custom: z.object({ name_ar: z.string().max(80).optional(), name_en: z.string().max(80).optional(), sub_ar: z.string().max(300).optional(), sub_en: z.string().max(300).optional() }).optional(), vvip_custom: z.object({ name_ar: z.string().max(80).optional(), name_en: z.string().max(80).optional(), sub_ar: z.string().max(300).optional(), sub_en: z.string().max(300).optional() }).optional() }).optional(), hidden: z.object({ vip: z.boolean().optional(), vvip: z.boolean().optional(), vip_custom: z.boolean().optional(), vvip_custom: z.boolean().optional() }).optional(), contents: z.object({ vip: z.array(z.string().max(80)).max(4).optional(), vvip: z.array(z.string().max(80)).max(4).optional() }).optional() }).default({ vip: 0, vvip: 0 }),
      lowStock: z.number().int().min(0).max(1000),
    }),
  )
  .handler(async ({ data }) => {
    await requireAdmin("owner");
    const cur = await getSettings();
    await saveSettings({ ...(data as StoreSettings), comingSoon: cur.comingSoon ?? [], homeHidden: cur.homeHidden ?? [] });
    return { ok: true };
  });

export const adminStaff = createServerFn({ method: "GET" }).handler(async () => {
  await requireAdmin("owner");
  return all<{ id: number; name: string; email: string; role: string; active: number; created_at: string }>(
    "SELECT id, name, email, role, active, created_at FROM admins ORDER BY id",
  );
});

export const adminAddStaff = createServerFn({ method: "POST" })
  .inputValidator(z.object({ name: z.string().trim().min(2).max(80), email: Email, password: z.string().min(10).max(100), role: z.enum(["owner", "staff"]) }))
  .handler(async ({ data }) => {
    await requireAdmin("owner");
    const exists = await first("SELECT 1 FROM admins WHERE email = ?", data.email);
    if (exists) return { ok: false, error: "email_taken" };
    await run("INSERT INTO admins (name, email, pass, role) VALUES (?, ?, ?, ?)", data.name, data.email, await hashPassword(data.password), data.role);
    return { ok: true, error: "" };
  });

export const adminToggleStaff = createServerFn({ method: "POST" })
  .inputValidator(z.object({ id: z.number().int().positive(), active: z.boolean() }))
  .handler(async ({ data }) => {
    const me = await requireAdmin("owner");
    if (me.id === data.id) return { ok: false };
    await run("UPDATE admins SET active = ? WHERE id = ?", data.active ? 1 : 0, data.id);
    if (!data.active) await run("DELETE FROM sessions WHERE kind = 'admin' AND user_id = ?", data.id);
    return { ok: true };
  });


// ---------- payment and email keys (owner only, write-only) ----------
export const adminKeysStatus = createServerFn({ method: "GET" }).handler(async () => {
  await requireAdmin("owner");
  const k = await getSecrets();
  return {
    mfSet: !!k.mfToken,
    mfHint: k.mfToken ? `…${k.mfToken.slice(-4)}` : "",
    mfCountry: k.mfCountry,
    resendSet: !!k.resendKey,
    resendHint: k.resendKey ? `…${k.resendKey.slice(-4)}` : "",
    notifyEmail: k.notifyEmail,
  };
});

export const adminSaveKeys = createServerFn({ method: "POST" })
  .inputValidator(
    z.object({
      mfToken: z.string().trim().max(1000).optional(),
      mfCountry: z.enum(["QAT", "KWT", "SAU", "ARE", "BHR", "OMN"]).optional(),
      clearMf: z.boolean().optional(),
      resendKey: z.string().trim().max(300).optional(),
      clearResend: z.boolean().optional(),
      notifyEmail: z.string().trim().max(120).optional(),
    }),
  )
  .handler(async ({ data }) => {
    await requireAdmin("owner");
    const k = await getSecrets();
    if (data.clearMf) k.mfToken = "";
    else if (data.mfToken) k.mfToken = data.mfToken;
    if (data.mfCountry) k.mfCountry = data.mfCountry;
    if (data.clearResend) k.resendKey = "";
    else if (data.resendKey) k.resendKey = data.resendKey;
    if (data.notifyEmail !== undefined) k.notifyEmail = data.notifyEmail;
    await saveSecrets(k);
    return { ok: true };
  });

export const adminTestEmail = createServerFn({ method: "POST" }).handler(async () => {
  await requireAdmin("owner");
  const ok = await notifyOwner("Suhail store: test email | رسالة تجريبية", ["هذه رسالة تجريبية من متجر سهيل.", "This is a test email from the Suhail store. New order alerts will arrive like this."]);
  return { ok };
});

/** Latest order id, polled by the admin panel to raise a new-order alert. */
export const adminLatestOrder = createServerFn({ method: "GET" }).handler(async () => {
  await requireAdmin();
  const r = await first<{ id: number; number: string; total: number; name: string }>("SELECT id, number, total, name FROM orders ORDER BY id DESC LIMIT 1");
  const n = await first<{ n: number }>("SELECT COUNT(*) AS n FROM orders WHERE status = 'new'");
  return { latest: r ?? null, newCount: n?.n ?? 0 };
});


/** Owner/staff creates a fresh card payment link for an unpaid order (to send on WhatsApp). */
export const adminPayLink = createServerFn({ method: "POST" })
  .inputValidator(z.object({ id: z.number().int().positive() }))
  .handler(async ({ data }) => {
    await requireAdmin();
    const o = await first<{ number: string; total: number; name: string; phone: string; email: string; payment_status: string; pay_test: number; country: string }>(
      "SELECT number, total, name, phone, email, payment_status, pay_test, country FROM orders WHERE id = ?",
      data.id,
    );
    if (!o || o.payment_status === "paid") return { ok: false as const, error: "not_payable" };
    const cfg = await mfConfig(!!o.pay_test);
    if (!cfg || cfg.test !== !!o.pay_test) return { ok: false as const, error: "no_gateway" };
    try {
      const dials: Record<string, string> = { QA: "+974", SA: "+966", AE: "+971", KW: "+965", BH: "+973", OM: "+968" };
      const inv = await createInvoice(cfg, { ...o, lang: "ar", origin: SITE_URL, dial: dials[o.country] ?? "+974" });
      await run("UPDATE orders SET pay_invoice = ?, payment = 'card' WHERE id = ?", inv.invoiceId, data.id);
      return { ok: true as const, url: inv.url };
    } catch {
      return { ok: false as const, error: "gateway_error" };
    }
  });

// ---------- blog ----------
export type AdminPost = {
  id: number; slug: string; title_ar: string; title_en: string; excerpt_ar: string; excerpt_en: string;
  body_ar: string; body_en: string; image: string; tags: string; health: number; published: number; published_at: string;
};

export const adminPosts = createServerFn({ method: "GET" }).handler(async () => {
  await requireAdmin();
  return all<AdminPost>("SELECT id, slug, title_ar, title_en, excerpt_ar, excerpt_en, body_ar, body_en, image, tags, health, published, published_at FROM posts ORDER BY published_at DESC");
});

export const adminSavePost = createServerFn({ method: "POST" })
  .inputValidator(
    z.object({
      id: z.number().int().positive().optional(),
      slug: z.string().trim().min(2).max(100).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
      title_ar: z.string().trim().min(2).max(200),
      title_en: z.string().trim().max(200).default(""),
      excerpt_ar: z.string().trim().max(400).default(""),
      excerpt_en: z.string().trim().max(400).default(""),
      body_ar: z.string().max(40000).default(""),
      body_en: z.string().max(40000).default(""),
      image: z.string().trim().max(400).default(""),
      tags: z.enum(["health", "guide", "beauty", "news"]).default("guide"),
      health: z.boolean().default(false),
      published: z.boolean().default(true),
    }),
  )
  .handler(async ({ data }) => {
    await requireAdmin();
    const clash = await first<{ id: number }>("SELECT id FROM posts WHERE slug = ? AND id != ?", data.slug, data.id ?? 0);
    if (clash) return { ok: false as const, error: "slug_taken" };
    const vals = [data.slug, data.title_ar, data.title_en, data.excerpt_ar, data.excerpt_en, data.body_ar, data.body_en, data.image, data.tags, data.health ? 1 : 0, data.published ? 1 : 0];
    if (data.id) {
      await run(
        "UPDATE posts SET slug=?, title_ar=?, title_en=?, excerpt_ar=?, excerpt_en=?, body_ar=?, body_en=?, image=?, tags=?, health=?, published=?, updated_at=datetime('now') WHERE id=?",
        ...vals,
        data.id,
      );
      return { ok: true as const, id: data.id };
    }
    const r = await run(
      "INSERT INTO posts (slug, title_ar, title_en, excerpt_ar, excerpt_en, body_ar, body_en, image, tags, health, published) VALUES (?,?,?,?,?,?,?,?,?,?,?)",
      ...vals,
    );
    return { ok: true as const, id: Number(r.meta.last_row_id) };
  });

export const adminDeletePost = createServerFn({ method: "POST" })
  .inputValidator(z.object({ id: z.number().int().positive() }))
  .handler(async ({ data }) => {
    await requireAdmin("owner");
    await run("DELETE FROM posts WHERE id = ?", data.id);
    return { ok: true };
  });

/** Turns a category on in the store, or greys it out as "coming soon". */
export const adminSetComingSoon = createServerFn({ method: "POST" })
  .inputValidator(z.object({ category: z.enum(["honey", "beauty", "special"]), soon: z.boolean() }))
  .handler(async ({ data }) => {
    await requireAdmin("owner");
    const s = await getSettings();
    const list = new Set(s.comingSoon ?? []);
    if (data.soon) list.add(data.category);
    else list.delete(data.category);
    await saveSettings({ ...s, comingSoon: [...list] });
    return { ok: true, comingSoon: [...list] };
  });

export const adminGetComingSoon = createServerFn({ method: "GET" }).handler(async () => {
  await requireAdmin();
  const s = await getSettings();
  return s.comingSoon ?? [];
});

/** Checkouts started but not finished, newest first (older than 30 minutes, last 30 days). */
export const adminCartDrafts = createServerFn({ method: "GET" }).handler(async () => {
  await requireAdmin();
  return all<{ id: number; name: string; phone: string; email: string; items: string; total: number; lang: string; reminded_at: string | null; updated_at: string }>(
    `SELECT id, name, phone, email, items, total, lang, reminded_at, updated_at FROM cart_drafts
     WHERE ordered = 0 AND updated_at < datetime('now', '-30 minutes') AND updated_at > datetime('now', '-30 days')
     ORDER BY updated_at DESC LIMIT 200`,
  );
});

export const adminCartDraftAction = createServerFn({ method: "POST" })
  .inputValidator(z.object({ id: z.number().int().positive(), action: z.enum(["reminded", "delete"]) }))
  .handler(async ({ data }) => {
    await requireAdmin();
    if (data.action === "delete") await run("DELETE FROM cart_drafts WHERE id = ?", data.id);
    else await run("UPDATE cart_drafts SET reminded_at = datetime('now') WHERE id = ?", data.id);
    return { ok: true };
  });

/** Shows or hides a tile in "Shop by category" on the homepage. */
export const adminSetHomeTile = createServerFn({ method: "POST" })
  .inputValidator(z.object({ id: z.enum(["honey", "beauty", "special", "vip"]), hidden: z.boolean() }))
  .handler(async ({ data }) => {
    await requireAdmin();
    const s = await getSettings();
    const list = new Set(s.homeHidden ?? []);
    if (data.hidden) list.add(data.id);
    else list.delete(data.id);
    await saveSettings({ ...s, homeHidden: [...list] });
    return { ok: true, homeHidden: [...list] };
  });

/** Deletes a product for good. If old orders mention it, it is archived instead so those orders stay intact. */
export const adminDeleteProduct = createServerFn({ method: "POST" })
  .inputValidator(z.object({ id: z.number().int().positive() }))
  .handler(async ({ data }) => {
    await requireAdmin("owner");
    const used = await first<{ n: number }>(
      "SELECT COUNT(*) AS n FROM order_items WHERE variant_id IN (SELECT id FROM variants WHERE product_id = ?)",
      data.id,
    );
    if ((used?.n ?? 0) > 0) {
      await run("UPDATE products SET active = 0, deleted = 1, featured = 0 WHERE id = ?", data.id);
      await run("UPDATE variants SET active = 0 WHERE product_id = ?", data.id);
      return { ok: true, archived: true };
    }
    await run("DELETE FROM variants WHERE product_id = ?", data.id);
    await run("DELETE FROM products WHERE id = ?", data.id);
    return { ok: true, archived: false };
  });

/** Saves the display order of products (the ids in the order they should appear). */
export const adminReorderProducts = createServerFn({ method: "POST" })
  .inputValidator(z.object({ ids: z.array(z.number().int().positive()).min(1).max(300) }))
  .handler(async ({ data }) => {
    await requireAdmin();
    for (let i = 0; i < data.ids.length; i++) await run("UPDATE products SET sort = ? WHERE id = ?", (i + 1) * 10, data.ids[i]);
    return { ok: true };
  });
