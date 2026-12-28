import { createServerFn } from "@tanstack/react-start";
import { getCookie, getRequest, getRequestHeader, setCookie } from "@tanstack/react-start/server";
import { z } from "zod";

import {
  createSession,
  currentAdmin,
  currentCustomer,
  destroySession,
  hashPassword,
  recordFailure,
  tooManyAttempts,
  verifyPassword,
} from "./auth.server";
import { all, attachVariants, first, getSettings, normPhone, run } from "./db.server";
import { notifyOwner } from "./notify.server";
import { findOrder, markPaid } from "./order-pay.server";
import { createInvoice, createSession as createPaySession, mfConfig, sessionResult } from "./payments.server";
import { computeQuote, QuoteInput } from "./orders.server";
import { COUNTRY_CURRENCY, CURRENCIES, ORDER_STATUSES, SITE_URL, toCurrency, type CurrencyCode, type Lang, type Product, type PublicSettings } from "./site";

type ProductRow = Omit<Product, "variants">;

// ---------- language ----------
export const getLang = createServerFn({ method: "GET" }).handler(async (): Promise<Lang> => {
  return getCookie("lang") === "en" ? "en" : "ar";
});

export const setLang = createServerFn({ method: "POST" })
  .inputValidator(z.object({ lang: z.enum(["ar", "en"]) }))
  .handler(async ({ data }) => {
    setCookie("lang", data.lang, { path: "/", maxAge: 365 * 86400, sameSite: "lax", secure: true });
    return { ok: true };
  });

// ---------- visitor currency (from location, like Amazon) ----------
const GEO_CUR: Record<string, CurrencyCode> = { QA: "QAR", SA: "SAR", AE: "AED", KW: "KWD", BH: "BHD", OM: "OMR" };

export const getVisitor = createServerFn({ method: "GET" }).handler(async (): Promise<{ currency: CurrencyCode; country: string }> => {
  let country = "";
  try {
    country = (getRequestHeader("cf-ipcountry") || "").toUpperCase();
    if (!country) {
      const cf = (getRequest() as unknown as { cf?: { country?: string } }).cf;
      country = (cf?.country || "").toUpperCase();
    }
  } catch {
    country = "";
  }
  const chosen = getCookie("cur");
  const currency = chosen && chosen in CURRENCIES ? (chosen as CurrencyCode) : GEO_CUR[country] ?? "QAR";
  return { currency, country };
});

export const setCurrency = createServerFn({ method: "POST" })
  .inputValidator(z.object({ currency: z.enum(["QAR", "SAR", "AED", "KWD", "BHD", "OMR"]) }))
  .handler(async ({ data }) => {
    setCookie("cur", data.currency, { path: "/", maxAge: 365 * 86400, sameSite: "lax", secure: true });
    return { ok: true };
  });

// ---------- catalog ----------
export const getPublicSettings = createServerFn({ method: "GET" }).handler(
  async (): Promise<PublicSettings> => {
    const s = await getSettings();
    const { lowStock: _low, ...pub } = s;
    return pub;
  },
);

export const listProducts = createServerFn({ method: "GET" })
  .inputValidator(
    z.object({
      category: z.string().max(20).optional(),
      q: z.string().max(80).optional(),
      sort: z.enum(["featured", "price_asc", "price_desc", "new"]).optional(),
      featured: z.boolean().optional(),
    }),
  )
  .handler(async ({ data }) => {
    const where: string[] = ["active = 1"];
    const params: unknown[] = [];
    if (data.category) {
      where.push("category = ?");
      params.push(data.category);
    }
    if (data.featured) where.push("featured = 1");
    if (data.q && data.q.trim()) {
      const like = `%${data.q.trim()}%`;
      where.push("(name_ar LIKE ? OR name_en LIKE ? OR desc_ar LIKE ? OR desc_en LIKE ?)");
      params.push(like, like, like, like);
    }
    const order = data.sort === "new" ? "created_at DESC, id DESC" : "sort, id";
    const rows = await all<ProductRow>(
      `SELECT * FROM products WHERE ${where.join(" AND ")} ORDER BY ${order}`,
      ...params,
    );
    const products = await attachVariants(rows);
    const mp = (p: Product) => Math.min(...p.variants.map((v) => v.price), 1e9);
    if (data.sort === "price_asc") products.sort((a, b) => mp(a) - mp(b));
    if (data.sort === "price_desc") products.sort((a, b) => mp(b) - mp(a));
    return products.filter((p) => p.variants.length > 0);
  });

export const getProduct = createServerFn({ method: "GET" })
  .inputValidator(z.object({ slug: z.string().max(80) }))
  .handler(async ({ data }) => {
    const row = await first<ProductRow>("SELECT * FROM products WHERE slug = ? AND active = 1", data.slug);
    if (!row) return null;
    const [product] = await attachVariants([row]);
    const relRows = await all<ProductRow>(
      "SELECT * FROM products WHERE category = ? AND id != ? AND active = 1 ORDER BY featured DESC, sort LIMIT 4",
      row.category,
      row.id,
    );
    const related = await attachVariants(relRows);
    return { product, related };
  });

// ---------- checkout ----------
export const quoteOrder = createServerFn({ method: "POST" })
  .inputValidator(QuoteInput)
  .handler(async ({ data }) => {
    const c = await currentCustomer().catch(() => null);
    const q = await computeQuote(data, c?.id ?? null);
    return { ...q, needs: undefined };
  });

export const getPaymentInfo = createServerFn({ method: "GET" }).handler(async () => {
  const admin = await currentAdmin().catch(() => null);
  const cfg = await mfConfig(!!admin);
  return { cardReady: !!cfg, cardTest: !!cfg?.test };
});

const DIALS: Record<string, string> = { QA: "+974", SA: "+966", AE: "+971", KW: "+965", BH: "+973", OM: "+968" };

async function startCardPayment(o: { number: string; total: number; name: string; phone: string; email: string; country?: string }, test: boolean, lang: "ar" | "en") {
  const cfg = await mfConfig(test);
  if (!cfg) throw new Error("card_unavailable");
  const inv = await createInvoice(cfg, { ...o, lang, origin: SITE_URL, dial: DIALS[o.country ?? "QA"] });
  await run("UPDATE orders SET pay_invoice = ? WHERE number = ?", inv.invoiceId, o.number);
  return inv.url;
}

/** Customer retries payment for an unpaid card/link order (from the order page). */
export const payOrder = createServerFn({ method: "POST" })
  .inputValidator(z.object({ number: z.string().trim().max(30), lang: z.enum(["ar", "en"]).default("ar") }))
  .handler(async ({ data }) => {
    const o = await first<{ number: string; total: number; name: string; phone: string; email: string; payment: string; payment_status: string; status: string; pay_test: number; country: string }>(
      "SELECT number, total, name, phone, email, payment, payment_status, status, pay_test, country FROM orders WHERE number = ?",
      data.number.toUpperCase(),
    );
    if (!o || o.payment_status === "paid" || o.status === "cancelled" || o.payment === "cod") return { ok: false as const };
    try {
      const admin = await currentAdmin().catch(() => null);
      const url = await startCardPayment(o, !!o.pay_test && !!admin, data.lang);
      await run("UPDATE orders SET payment = 'card' WHERE number = ?", o.number);
      return { ok: true as const, url };
    } catch {
      return { ok: false as const };
    }
  });

/** Payment state for the order confirmation page (no personal data). */
export const orderPayState = createServerFn({ method: "POST" })
  .inputValidator(z.object({ number: z.string().trim().max(30) }))
  .handler(async ({ data }) => {
    const o = await first<{ payment: string; payment_status: string; total: number; status: string; country: string; pay_test: number; currency: string; total_local: number }>(
      "SELECT payment, payment_status, total, status, country, pay_test, currency, total_local FROM orders WHERE number = ?",
      data.number.toUpperCase(),
    );
    return o ?? null;
  });

/** Opens an in-page card form session for an unpaid card order. */
export const startEmbeddedPayment = createServerFn({ method: "POST" })
  .inputValidator(z.object({ number: z.string().trim().max(30), lang: z.enum(["ar", "en"]).default("ar") }))
  .handler(async ({ data }) => {
    const o = await first<{ number: string; total: number; name: string; phone: string; email: string; payment: string; payment_status: string; status: string; pay_test: number; country: string; currency: string; total_local: number }>(
      "SELECT number, total, name, phone, email, payment, payment_status, status, pay_test, country, currency, total_local FROM orders WHERE number = ?",
      data.number.toUpperCase(),
    );
    if (!o || o.payment_status === "paid" || o.status === "cancelled" || o.payment === "cod") return { ok: false as const };
    const admin = await currentAdmin().catch(() => null);
    const cfg = await mfConfig(!!o.pay_test && !!admin);
    if (!cfg || cfg.test !== !!o.pay_test) return { ok: false as const };
    try {
      const local = o.currency !== "QAR" && o.total_local > 0;
      const sess = await createPaySession(cfg, {
        ...o,
        total: local ? o.total_local : o.total,
        currency: local ? o.currency : "QAR",
        lang: data.lang,
        origin: SITE_URL,
        dial: DIALS[o.country],
      });
      await run("UPDATE orders SET pay_session = ?, payment = 'card' WHERE number = ?", sess.sessionId, o.number);
      return { ok: true as const, sessionId: sess.sessionId, script: cfg.script, test: cfg.test };
    } catch (e) {
      return { ok: false as const, error: e instanceof Error ? e.message : "error" };
    }
  });

/** Called after the in-page form finishes: checks the result with MyFatoorah on the server. */
export const confirmEmbeddedPayment = createServerFn({ method: "POST" })
  .inputValidator(z.object({ number: z.string().trim().max(30) }))
  .handler(async ({ data }) => {
    const row = await first<{ pay_session: string; pay_test: number; total: number; currency: string; total_local: number }>(
      "SELECT pay_session, pay_test, total, currency, total_local FROM orders WHERE number = ?",
      data.number.toUpperCase(),
    );
    if (!row?.pay_session) return { paid: false };
    const cfg = await mfConfig(!!row.pay_test);
    if (!cfg || cfg.test !== !!row.pay_test) return { paid: false };
    const r = await sessionResult(cfg, row.pay_session).catch(() => null);
    if (!r || !r.paid) return { paid: false };
    const wantCur = row.currency !== "QAR" && row.total_local > 0 ? row.currency : "QAR";
    const wantAmt = wantCur === "QAR" ? row.total : row.total_local;
    const amountOk = cfg.test || (Math.abs(r.amount - wantAmt) < 0.01 && (r.currency || wantCur) === wantCur);
    if (!amountOk) return { paid: false };
    const o = await findOrder(data.number.toUpperCase());
    if (o) await markPaid(o, r.paymentId, r.invoiceId);
    return { paid: true };
  });

const PlaceInput = QuoteInput.extend({
  payment: z.enum(["cod", "card", "link"]).default("cod"),
  city: z.string().trim().max(80).default(""),
  lang: z.enum(["ar", "en"]).default("ar"),
  name: z.string().trim().min(2).max(80),
  phone: z.string().trim().min(8).max(20),
  email: z.string().trim().max(120).default(""),
  address: z.string().trim().min(4).max(400),
  slot: z.string().max(20).default(""),
  notes: z.string().max(500).default(""),
  giftMessage: z.string().max(300).default(""),
});

function orderNumber(): string {
  const d = new Date();
  const ymd = `${String(d.getUTCFullYear()).slice(2)}${String(d.getUTCMonth() + 1).padStart(2, "0")}${String(d.getUTCDate()).padStart(2, "0")}`;
  const rnd = crypto.getRandomValues(new Uint32Array(1))[0] % 10000;
  return `SH-${ymd}-${String(rnd).padStart(4, "0")}`;
}

export const placeOrder = createServerFn({ method: "POST" })
  .inputValidator(PlaceInput)
  .handler(async ({ data }) => {
    const settings = await getSettings();
    const gccCountry = data.country === "QA" ? null : settings.gcc.countries.find((c) => c.id === data.country && c.enabled) ?? null;
    if (data.country === "QA") {
      if (!settings.zones.some((z) => z.id === data.zone)) return { ok: false as const, errors: ["zone"] };
    } else {
      if (!settings.gcc.enabled || !gccCountry) return { ok: false as const, errors: ["country"] };
      if (data.city.length < 2) return { ok: false as const, errors: ["city"] };
    }
    const admin = await currentAdmin().catch(() => null);
    const cfg = await mfConfig(!!admin);
    let payment = data.payment;
    if (payment === "card" && !cfg) payment = data.country === "QA" ? "cod" : "link";
    if (data.country !== "QA" && payment === "cod") payment = cfg ? "card" : "link";
    if (data.country === "QA" && payment === "link") payment = "cod";
    const buyer = await currentCustomer().catch(() => null);
    const q = await computeQuote(data, buyer?.id ?? null);
    if (!q.ok) return { ok: false as const, errors: q.errors };
    if (data.code && !q.discountCode) return { ok: false as const, errors: [`discount:${q.discountError}`] };

    // Reserve stock; roll back on any failure.
    const reserved: [number, number][] = [];
    for (const [vid, qty] of Object.entries(q.needs)) {
      const res = await run("UPDATE variants SET stock = stock - ? WHERE id = ? AND stock >= ?", qty, Number(vid), qty);
      if (!res.meta.changes) {
        for (const [rv, rq] of reserved) await run("UPDATE variants SET stock = stock + ? WHERE id = ?", rq, rv);
        return { ok: false as const, errors: [`stock:${vid}:0`] };
      }
      reserved.push([Number(vid), qty]);
    }

    const customer = await currentCustomer();
    let number = orderNumber();
    for (let i = 0; i < 5; i++) {
      const exists = await first("SELECT 1 FROM orders WHERE number = ?", number);
      if (!exists) break;
      number = orderNumber();
    }
    const zone = data.country === "QA" ? settings.zones.find((z) => z.id === data.zone)! : null;
    const zoneLabel = zone ? `${zone.ar} | ${zone.en}` : `${gccCountry!.ar} | ${gccCountry!.en}`;
    const isTest = payment === "card" && !!cfg?.test;
    const currency: CurrencyCode = COUNTRY_CURRENCY[data.country] ?? "QAR";
    const totalLocal = toCurrency(q.total, currency);
    const ins = await run(
      `INSERT INTO orders (number, customer_id, name, phone, email, zone, address, slot, notes, gift_wrap, gift_message,
        subtotal, discount, discount_code, delivery_fee, extras_fee, total, payment, payment_status, status,
        country, city, weight_kg, pay_test, currency, fx_rate, total_local)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'unpaid', 'new', ?, ?, ?, ?, ?, ?, ?)`,
      number,
      customer?.id ?? null,
      data.name,
      data.phone,
      data.email,
      zoneLabel,
      data.address,
      data.country === "QA" ? data.slot : "",
      data.notes,
      data.giftWrap ? 1 : 0,
      data.giftMessage,
      q.subtotal,
      Math.round((q.discount + q.pointsDiscount) * 100) / 100,
      q.pointsUsed > 0 ? `${q.discountCode ? `${q.discountCode} + ` : ""}POINTS-${q.pointsUsed}` : q.discountCode,
      q.deliveryFee,
      q.giftWrapFee,
      q.total,
      payment,
      data.country,
      data.city,
      q.weightKg,
      isTest ? 1 : 0,
      currency,
      CURRENCIES[currency].rate,
      totalLocal,
    );
    const orderId = Number(ins.meta.last_row_id);
    for (const it of q.items) {
      await run(
        "INSERT INTO order_items (order_id, variant_id, product_id, name, variant_label, qty, price, gift_group) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
        orderId,
        it.variantId,
        it.productId,
        it.name,
        it.label,
        it.qty,
        it.price,
        it.group,
      );
    }
    if (q.traysFee > 0) {
      await run(
        "INSERT INTO order_items (order_id, variant_id, product_id, name, variant_label, qty, price, gift_group) VALUES (?, 0, 0, ?, '', 1, ?, 'trays')",
        orderId,
        "علب الهدايا | Gift boxes",
        q.traysFee,
      );
    }
    for (const [vid, qty] of reserved) {
      await run("INSERT INTO stock_moves (variant_id, delta, reason, ref, by_name) VALUES (?, ?, 'order', ?, 'store')", vid, -qty, number);
    }
    await run("INSERT INTO order_events (order_id, status, note, by_name) VALUES (?, 'new', '', 'customer')", orderId);
    if (q.discountCode) await run("UPDATE discounts SET used = used + 1 WHERE code = ?", q.discountCode);
    if (q.pointsUsed > 0 && buyer) await run("INSERT INTO loyalty (customer_id, order_id, points, reason) VALUES (?, ?, ?, 'spend')", buyer.id, orderId, -q.pointsUsed);
    // this customer finished their order, so their started checkout is no longer "left behind"
    await run("UPDATE cart_drafts SET ordered = 1, updated_at = datetime('now') WHERE phone_digits = ? AND ordered = 0", data.phone.replace(/\D/g, "")).catch(() => null);

    const payLabel = payment === "cod" ? "الدفع عند الاستلام | Cash on delivery" : payment === "card" ? "بطاقة (بانتظار الدفع) | Card (awaiting payment)" : "رابط دفع يرسل للعميل | Send payment link";
    await notifyOwner(`${isTest ? "[TEST] " : ""}طلب جديد ${number} | ${q.total} QAR`, [
      `طلب جديد من موقع سهيل | New Suhail order`,
      `${number}${isTest ? " (TEST)" : ""}`,
      ...q.items.map((it) => `- ${it.name.split(" | ")[0]} (${it.label.split(" | ")[0]}) x${it.qty}`),
      `الإجمالي | Total: ${q.total} QAR${currency !== "QAR" ? ` (${totalLocal} ${currency})` : ""}`,
      `الدفع | Payment: ${payLabel}`,
      `${data.name} | ${data.phone}${data.email ? ` | ${data.email}` : ""}`,
      `${zoneLabel.split(" | ")[0]}${data.city ? `، ${data.city}` : ""}، ${data.address}`,
      `${SITE_URL}/admin?tab=orders`,
    ]);

    return { ok: true as const, number, total: q.total, totalLocal, currency, whatsapp: settings.whatsapp, payment, payNow: payment === "card" };
  });

/** Saves a started checkout (contact + cart) so the shop can remind the customer if they don't finish. */
export const saveCartDraft = createServerFn({ method: "POST" })
  .inputValidator(
    z.object({
      token: z.string().regex(/^[a-z0-9]{16,40}$/),
      name: z.string().trim().max(80),
      phone: z.string().trim().max(24),
      email: z.string().trim().max(120),
      items: z.array(z.object({ n: z.string().max(120), q: z.number().int().min(1).max(99) })).min(1).max(30),
      total: z.number().min(0).max(1000000),
      lang: z.enum(["ar", "en"]),
    }),
  )
  .handler(async ({ data }) => {
    const digits = data.phone.replace(/\D/g, "");
    if (digits.length < 8 && !/^\S+@\S+\.\S+$/.test(data.email)) return { ok: false };
    await run(
      `INSERT INTO cart_drafts (token, name, phone, phone_digits, email, items, total, lang) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(token) DO UPDATE SET name = excluded.name, phone = excluded.phone, phone_digits = excluded.phone_digits, email = excluded.email,
         items = excluded.items, total = excluded.total, lang = excluded.lang, updated_at = datetime('now') WHERE cart_drafts.ordered = 0`,
      data.token, data.name, data.phone, digits, data.email, JSON.stringify(data.items), data.total, data.lang,
    );
    // privacy: unfinished checkouts are kept for 30 days at most
    await run("DELETE FROM cart_drafts WHERE updated_at < datetime('now', '-30 days')").catch(() => null);
    return { ok: true };
  });

export const trackOrder = createServerFn({ method: "POST" })
  .inputValidator(z.object({ number: z.string().trim().max(30), phone: z.string().trim().max(20) }))
  .handler(async ({ data }) => {
    type TrackRow = {
      id: number; number: string; name: string; phone: string; zone: string; address: string; slot: string; status: string;
      total: number; subtotal: number; discount: number; delivery_fee: number; extras_fee: number; created_at: string;
    };
    const o = await first<TrackRow>(
      "SELECT id, number, name, phone, zone, address, slot, status, total, subtotal, discount, delivery_fee, extras_fee, created_at FROM orders WHERE number = ?",
      data.number.toUpperCase(),
    );
    if (!o || normPhone(o.phone) !== normPhone(data.phone)) return null;
    const items = await all<{ name: string; variant_label: string; qty: number; price: number; gift_group: string }>(
      "SELECT name, variant_label, qty, price, gift_group FROM order_items WHERE order_id = ?",
      o.id,
    );
    const events = await all<{ status: string; at: string }>(
      "SELECT status, at FROM order_events WHERE order_id = ? ORDER BY id",
      o.id,
    );
    const { id: _id, phone: _phone, ...order } = o;
    return { order, items, events, statuses: [...ORDER_STATUSES] as string[] };
  });

// ---------- customers ----------
const Email = z.string().trim().toLowerCase().email().max(120);

export const me = createServerFn({ method: "GET" }).handler(async () => currentCustomer());

/** The signed-in customer's Suhail points. */
export const myPoints = createServerFn({ method: "GET" }).handler(async () => {
  const c = await currentCustomer();
  const s = await getSettings();
  const cfg = s.loyalty ?? { enabled: true, perQar: 1, valuePer100: 5 };
  if (!c) return { enabled: cfg.enabled, balance: 0, perQar: cfg.perQar, valuePer100: cfg.valuePer100, history: [] as { points: number; reason: string; created_at: string; number: string | null }[] };
  const b = await first<{ p: number | null }>("SELECT SUM(points) AS p FROM loyalty WHERE customer_id = ?", c.id);
  const history = await all<{ points: number; reason: string; created_at: string; number: string | null }>(
    "SELECT l.points, l.reason, l.created_at, o.number FROM loyalty l LEFT JOIN orders o ON o.id = l.order_id WHERE l.customer_id = ? ORDER BY l.id DESC LIMIT 20",
    c.id,
  );
  return { enabled: cfg.enabled, balance: Math.max(0, b?.p ?? 0), perQar: cfg.perQar, valuePer100: cfg.valuePer100, history };
});

export const register = createServerFn({ method: "POST" })
  .inputValidator(
    z.object({ name: z.string().trim().min(2).max(80), email: Email, phone: z.string().trim().max(20).default(""), password: z.string().min(8).max(100) }),
  )
  .handler(async ({ data }) => {
    const exists = await first("SELECT 1 FROM customers WHERE email = ?", data.email);
    if (exists) return { ok: false, error: "email_taken" };
    const pass = await hashPassword(data.password);
    const r = await run("INSERT INTO customers (name, email, phone, pass) VALUES (?, ?, ?, ?)", data.name, data.email, data.phone, pass);
    await createSession("customer", Number(r.meta.last_row_id));
    return { ok: true, error: "" };
  });

export const login = createServerFn({ method: "POST" })
  .inputValidator(z.object({ email: Email, password: z.string().min(1).max(100) }))
  .handler(async ({ data }) => {
    const key = `c:${data.email}`;
    if (await tooManyAttempts(key)) return { ok: false, error: "too_many" };
    const c = await first<{ id: number; pass: string }>("SELECT id, pass FROM customers WHERE email = ?", data.email);
    if (!c || !(await verifyPassword(data.password, c.pass))) {
      await recordFailure(key);
      return { ok: false, error: "wrong" };
    }
    await createSession("customer", c.id);
    return { ok: true, error: "" };
  });

export const logout = createServerFn({ method: "POST" }).handler(async () => {
  await destroySession("customer");
  return { ok: true };
});

export const updateProfile = createServerFn({ method: "POST" })
  .inputValidator(z.object({ name: z.string().trim().min(2).max(80), phone: z.string().trim().max(20) }))
  .handler(async ({ data }) => {
    const c = await currentCustomer();
    if (!c) return { ok: false };
    await run("UPDATE customers SET name = ?, phone = ? WHERE id = ?", data.name, data.phone, c.id);
    return { ok: true };
  });

export const myOrders = createServerFn({ method: "GET" }).handler(async () => {
  const c = await currentCustomer();
  if (!c) return [];
  return all<{ number: string; status: string; total: number; created_at: string; phone: string }>(
    "SELECT number, status, total, created_at, phone FROM orders WHERE customer_id = ? ORDER BY id DESC LIMIT 50",
    c.id,
  );
});

// ---------- wishlist ----------
export const wishlistIds = createServerFn({ method: "GET" }).handler(async () => {
  const c = await currentCustomer();
  if (!c) return null;
  const rows = await all<{ product_id: number }>("SELECT product_id FROM wishlist WHERE customer_id = ?", c.id);
  return rows.map((r) => r.product_id);
});

export const setWishlist = createServerFn({ method: "POST" })
  .inputValidator(z.object({ productId: z.number().int().positive(), saved: z.boolean() }))
  .handler(async ({ data }) => {
    const c = await currentCustomer();
    if (!c) return { ok: false };
    if (data.saved) await run("INSERT OR IGNORE INTO wishlist (customer_id, product_id) VALUES (?, ?)", c.id, data.productId);
    else await run("DELETE FROM wishlist WHERE customer_id = ? AND product_id = ?", c.id, data.productId);
    return { ok: true };
  });

export const mergeWishlist = createServerFn({ method: "POST" })
  .inputValidator(z.object({ ids: z.array(z.number().int().positive()).max(100) }))
  .handler(async ({ data }) => {
    const c = await currentCustomer();
    if (!c) return { ok: false };
    for (const id of data.ids) await run("INSERT OR IGNORE INTO wishlist (customer_id, product_id) VALUES (?, ?)", c.id, id);
    return { ok: true };
  });

export const productsByIds = createServerFn({ method: "POST" })
  .inputValidator(z.object({ ids: z.array(z.number().int().positive()).max(100) }))
  .handler(async ({ data }) => {
    if (!data.ids.length) return [];
    const marks = data.ids.map(() => "?").join(",");
    const rows = await all<ProductRow>(`SELECT * FROM products WHERE active = 1 AND id IN (${marks})`, ...data.ids);
    return attachVariants(rows);
  });

// ---------- contact ----------
export const sendMessage = createServerFn({ method: "POST" })
  .inputValidator(
    z.object({
      kind: z.enum(["general", "special", "support"]),
      name: z.string().trim().min(2).max(80),
      phone: z.string().trim().max(20).default(""),
      email: z.string().trim().max(120).default(""),
      body: z.string().trim().min(5).max(2000),
      website: z.string().max(0).default(""), // honeypot
    }),
  )
  .handler(async ({ data }) => {
    await run("INSERT INTO messages (kind, name, phone, email, body) VALUES (?, ?, ?, ?, ?)", data.kind, data.name, data.phone, data.email, data.body);
    return { ok: true };
  });

export const sendSpecialRequest = createServerFn({ method: "POST" })
  .inputValidator(
    z.object({
      name: z.string().trim().min(2).max(80),
      phone: z.string().trim().min(6).max(24),
      email: Email,
      body: z.string().trim().min(10).max(3000),
      website: z.string().max(0).default(""), // honeypot
    }),
  )
  .handler(async ({ data }) => {
    await run("INSERT INTO messages (kind, name, phone, email, body) VALUES ('special', ?, ?, ?, ?)", data.name, data.phone, data.email, data.body);
    const emailed = await notifyOwner(
      `طلب خاص جديد من ${data.name} | Special request`,
      ["طلب خاص جديد من موقع سهيل", "", `الاسم: ${data.name}`, `الجوال: ${data.phone}`, `البريد: ${data.email}`, "", "الطلب:", ...data.body.split("\n")],
      { replyTo: data.email, to: "info@suhailhoneys.com" },
    );
    return { ok: true, emailed };
  });

export const sendCorporateRequest = createServerFn({ method: "POST" })
  .inputValidator(
    z.object({
      company: z.string().trim().min(2).max(120),
      name: z.string().trim().min(2).max(80),
      phone: z.string().trim().min(6).max(24),
      email: Email,
      qty: z.number().int().min(1).max(100000),
      budget: z.string().trim().max(40).default(""),
      date: z.string().trim().max(10).default(""),
      logo: z.string().max(200).regex(/^(\/api\/gift-media\?id=[a-f0-9]{32})?$/).default(""),
      body: z.string().trim().max(3000).default(""),
      website: z.string().max(0).default(""), // honeypot
    }),
  )
  .handler(async ({ data }) => {
    const lines = [
      `الشركة: ${data.company}`,
      `الاسم: ${data.name}`,
      `الجوال: ${data.phone}`,
      `البريد: ${data.email}`,
      `العدد: ${data.qty}`,
      data.budget ? `الميزانية للهدية: ${data.budget}` : "",
      data.date ? `مطلوب قبل: ${data.date}` : "",
      data.logo ? `الشعار: ${SITE_URL}${data.logo}` : "",
      data.body ? `التفاصيل: ${data.body}` : "",
    ].filter(Boolean);
    await run("INSERT INTO messages (kind, name, phone, email, body) VALUES ('corporate', ?, ?, ?, ?)", `${data.name} · ${data.company}`, data.phone, data.email, lines.join("\n"));
    const emailed = await notifyOwner(`طلب هدايا شركات من ${data.company} (${data.qty}) | Corporate gifts`, ["طلب هدايا شركات جديد من موقع سهيل", "", ...lines], { replyTo: data.email, to: "info@suhailhoneys.com" });
    return { ok: true, emailed };
  });

export const claimWelcome = createServerFn({ method: "POST" })
  .inputValidator(z.object({ email: Email, source: z.enum(["welcome", "quiz"]).default("welcome") }))
  .handler(async ({ data }) => {
    const existing = await first<{ code: string }>("SELECT code FROM subscribers WHERE email = ?", data.email);
    if (existing?.code) {
      const d = await first<{ used: number }>("SELECT used FROM discounts WHERE code = ?", existing.code);
      return { ok: true, code: existing.code, used: (d?.used ?? 0) > 0 };
    }
    const prior = await first("SELECT 1 FROM orders WHERE lower(email) = ?", data.email);
    if (prior) {
      await run("INSERT INTO subscribers (email, code, source) VALUES (?, '', ?) ON CONFLICT(email) DO UPDATE SET source = excluded.source", data.email, data.source);
      return { ok: false, code: "", used: true };
    }
    const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    const bytes = crypto.getRandomValues(new Uint8Array(6));
    const code = "SUHAIL10-" + Array.from(bytes, (b) => alphabet[b % alphabet.length]).join("");
    await run("INSERT INTO discounts (code, kind, value, min_subtotal, max_uses, active) VALUES (?, 'percent', 10, 0, 1, 1)", code);
    await run(
      "INSERT INTO subscribers (email, code, source) VALUES (?, ?, ?) ON CONFLICT(email) DO UPDATE SET code = excluded.code, source = excluded.source",
      data.email,
      code,
      data.source,
    );
    return { ok: true, code, used: false };
  });

export const subscribe = createServerFn({ method: "POST" })
  .inputValidator(z.object({ email: Email }))
  .handler(async ({ data }) => {
    await run("INSERT OR IGNORE INTO subscribers (email, source) VALUES (?, 'footer')", data.email);
    return { ok: true };
  });


// ---------- blog ----------
export type PostRow = {
  id: number; slug: string; title_ar: string; title_en: string; excerpt_ar: string; excerpt_en: string;
  body_ar: string; body_en: string; image: string; tags: string; health: number; published: number;
  published_at: string; updated_at: string;
};

export const listPosts = createServerFn({ method: "GET" }).handler(async () => {
  return all<Omit<PostRow, "body_ar" | "body_en">>(
    "SELECT id, slug, title_ar, title_en, excerpt_ar, excerpt_en, image, tags, health, published, published_at, updated_at FROM posts WHERE published = 1 ORDER BY published_at DESC LIMIT 100",
  ).catch(() => []);
});

export const getPost = createServerFn({ method: "GET" })
  .inputValidator(z.object({ slug: z.string().max(120) }))
  .handler(async ({ data }) => {
    const post = await first<PostRow>("SELECT * FROM posts WHERE slug = ? AND published = 1", data.slug);
    if (!post) return null;
    const more = await all<Pick<PostRow, "slug" | "title_ar" | "title_en" | "image" | "excerpt_ar" | "excerpt_en">>(
      "SELECT slug, title_ar, title_en, image, excerpt_ar, excerpt_en FROM posts WHERE published = 1 AND id != ? ORDER BY published_at DESC LIMIT 3",
      post.id,
    );
    let productSlug: string | null = null;
    if (post.slug.startsWith("about-")) {
      // Articles whose product lives under another slug (e.g. made by the invoice system).
      const ALIASES: Record<string, string[]> = {
        "anzer-honey": ["anzer-honey", "anzar-turkish-honey"],
        "osaimi-sidr-honey": ["osaimi-sidr-honey", "p-my071hw8"],
        "wildflower-honey": ["wildflower-honey", "american-wildflower-honey"],
      };
      for (const slug of ALIASES[post.slug.slice(6)] ?? [post.slug.slice(6)]) {
        const prod = await first<{ slug: string }>("SELECT slug FROM products WHERE slug = ? AND active = 1", slug);
        if (prod) {
          productSlug = prod.slug;
          break;
        }
      }
    }
    return { post, more, productSlug };
  });
