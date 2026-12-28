import { z } from "zod";
import { all, first, getSettings } from "./db.server";
import { allTrays, gccFee, is250, unitWeightKg, type TrayId } from "./site";

export const LineInput = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("item"), variantId: z.number().int().positive(), qty: z.number().int().min(1).max(50) }),
  z.object({
    kind: z.literal("gift"),
    tray: z.enum(["small", "medium", "large", "vip", "vvip", "vip_custom", "vvip_custom"]),
    variantIds: z.array(z.number().int().positive()).min(1).max(4),
    message: z.string().max(300).default(""),
    screen: z.string().max(500).regex(/^(https?:\/\/\S+|\/api\/gift-media\?id=[a-f0-9]{32})?$/).default(""),
    qty: z.number().int().min(1).max(10),
  }),
]);

export const QuoteInput = z.object({
  lines: z.array(LineInput).min(1).max(60),
  zone: z.string().max(40).default(""),
  country: z.enum(["QA", "SA", "AE", "KW", "BH", "OM"]).default("QA"),
  giftWrap: z.boolean().default(false),
  code: z.string().max(40).default(""),
  usePoints: z.boolean().default(false),
});
export type QuoteInputT = z.infer<typeof QuoteInput>;

type VRow = {
  id: number;
  product_id: number;
  label_ar: string;
  label_en: string;
  price: number;
  stock: number;
  active: number;
  p_active: number;
  category: string;
  name_ar: string;
  name_en: string;
};

export type QuotedItem = {
  variantId: number;
  productId: number;
  name: string;
  label: string;
  qty: number;
  price: number;
  group: string;
};

export type Quote = {
  ok: boolean;
  errors: string[];
  items: QuotedItem[];
  subtotal: number;
  traysFee: number;
  giftWrapFee: number;
  discount: number;
  discountCode: string;
  discountError: string;
  pointsBalance: number;
  pointsUsed: number;
  pointsDiscount: number;
  pointsValuePer100: number;
  deliveryFee: number;
  deliveryDays: string;
  weightKg: number;
  countryOk: boolean;
  total: number;
  needs: Record<number, number>;
};

const r2 = (n: number) => Math.round(n * 100) / 100;

export async function computeQuote(input: QuoteInputT, customerId: number | null = null): Promise<Quote> {
  const settings = await getSettings();
  const soonList: string[] = settings.comingSoon ?? [];
  const ids = new Set<number>();
  for (const l of input.lines) {
    if (l.kind === "item") ids.add(l.variantId);
    else l.variantIds.forEach((v) => ids.add(v));
  }
  const idList = [...ids];
  const marks = idList.map(() => "?").join(",");
  const rows = await all<VRow>(
    `SELECT v.id, v.product_id, v.label_ar, v.label_en, v.price, v.stock, v.active, p.active AS p_active, p.category, p.name_ar, p.name_en, p.slug
     FROM variants v JOIN products p ON p.id = v.product_id WHERE v.id IN (${marks})`,
    ...idList,
  );
  const byId = new Map(rows.map((r) => [r.id, r]));
  const slugOf = new Map(rows.map((r) => [r.product_id, (r as VRow & { slug?: string }).slug ?? ""]));
  const errors: string[] = [];
  const items: QuotedItem[] = [];
  const needs: Record<number, number> = {};
  let traysFee = 0;
  let weight = 0;

  const trays = allTrays(settings.giftVip, false); // a hidden VIP box cannot be ordered
  const add = (vid: number, qty: number, group: string, free = false) => {
    const v = byId.get(vid);
    if (!v || !v.active || !v.p_active || soonList.includes(v.category)) {
      errors.push(`unavailable:${vid}`);
      return;
    }
    needs[vid] = (needs[vid] ?? 0) + qty;
    weight += unitWeightKg(v.label_en) * qty;
    items.push({
      variantId: v.id,
      productId: v.product_id,
      name: `${v.name_ar} | ${v.name_en}`,
      label: `${v.label_ar} | ${v.label_en}`,
      qty,
      price: free ? 0 : v.price,
      group,
    });
  };

  input.lines.forEach((l, i) => {
    if (l.kind === "item") add(l.variantId, l.qty, "");
    else {
      const tray = trays.find((t) => t.id === (l.tray as TrayId));
      if (!tray) {
        errors.push("bad_tray");
        return;
      }
      if (l.variantIds.length > tray.slots) errors.push("tray_overflow");
      traysFee += tray.price * l.qty;
      weight += 0.5 * l.qty;
      const group = `gift-${i + 1}:${tray.id}:${l.message.replace(/[\r\n]+/g, " ").replace(/\|screen=/g, " ").slice(0, 300)}${(tray.id === "vvip" || tray.id === "vvip_custom") && l.screen ? `|screen=${l.screen}` : ""}`;
      const vipBox = tray.fixed || tray.pick4;
      if (vipBox && l.variantIds.length !== tray.slots) errors.push("tray_incomplete");
      if (vipBox && l.variantIds.some((vid) => !is250(byId.get(vid)?.label_en ?? ""))) errors.push("tray_size");
      if (vipBox && new Set(l.variantIds.map((vid) => byId.get(vid)?.product_id)).size !== l.variantIds.length) errors.push("tray_repeat");
      // the shop fixes what goes in each VIP box: the order must hold exactly those honeys
      const fixedSet = tray.fixed ? settings.giftVip?.contents?.[tray.id as "vip" | "vvip"] : undefined;
      if (fixedSet && fixedSet.length === tray.slots) {
        const slugs = l.variantIds.map((vid) => slugOf.get(byId.get(vid)?.product_id ?? 0) ?? "").sort();
        if (slugs.join("|") !== [...fixedSet].sort().join("|")) errors.push("tray_contents");
      }
      l.variantIds.forEach((vid) => add(vid, l.qty, group, !!tray.fixed));
    }
  });

  for (const [vid, qty] of Object.entries(needs)) {
    const v = byId.get(Number(vid));
    if (v && v.stock < qty) errors.push(`stock:${vid}:${v.stock}`);
  }

  const itemsTotal = items.reduce((s, it) => s + it.price * it.qty, 0);
  const subtotal = r2(itemsTotal + traysFee);

  let discount = 0;
  let discountCode = "";
  let discountError = "";
  const code = input.code.trim().toUpperCase();
  if (code) {
    const d = await first<{
      code: string;
      kind: string;
      value: number;
      min_subtotal: number;
      max_uses: number;
      used: number;
      active: number;
      expires_at: string;
      starts_at?: string;
    }>("SELECT * FROM discounts WHERE code = ?", code);
    const today = new Date().toISOString().slice(0, 10);
    if (!d || !d.active) discountError = "invalid";
    else if (d.starts_at && d.starts_at > today) discountError = "not_started";
    else if (d.expires_at && d.expires_at < today) discountError = "expired";
    else if (d.max_uses > 0 && d.used >= d.max_uses) discountError = "used_up";
    else if (subtotal < d.min_subtotal) discountError = `min:${d.min_subtotal}`;
    else {
      discount = d.kind === "percent" ? (subtotal * Math.min(d.value, 100)) / 100 : Math.min(d.value, subtotal);
      discount = r2(discount);
      discountCode = d.code;
    }
  }

  const giftWrapFee = input.giftWrap ? settings.giftWrapFee : 0;
  // Suhail points: spent in blocks of 100, never more than the goods left after the code discount
  const loyalty = settings.loyalty ?? { enabled: true, perQar: 1, valuePer100: 5 };
  let pointsBalance = 0;
  let pointsUsed = 0;
  let pointsDiscount = 0;
  if (customerId && loyalty.enabled) {
    const b = await first<{ p: number | null }>("SELECT SUM(points) AS p FROM loyalty WHERE customer_id = ?", customerId);
    pointsBalance = Math.max(0, b?.p ?? 0);
    if (input.usePoints && loyalty.valuePer100 > 0) {
      const room = Math.max(0, subtotal - discount);
      const blocks = Math.min(Math.floor(pointsBalance / 100), Math.floor(room / loyalty.valuePer100));
      pointsUsed = blocks * 100;
      pointsDiscount = r2(blocks * loyalty.valuePer100);
    }
  }
  const after = subtotal - discount - pointsDiscount;
  let deliveryFee = 0;
  let deliveryDays = "1-3";
  let countryOk = true;
  const weightKg = r2(weight + (input.country === "QA" ? 0 : settings.gcc.packagingKg));
  if (input.country === "QA") {
    const zone = settings.zones.find((z) => z.id === input.zone);
    deliveryFee = zone ? zone.fee : 0;
    if (settings.freeDeliveryOver > 0 && after >= settings.freeDeliveryOver) deliveryFee = 0;
  } else {
    const c = settings.gcc.enabled ? settings.gcc.countries.find((x) => x.id === input.country && x.enabled) : undefined;
    if (!c) {
      countryOk = false;
      errors.push("country");
    } else {
      deliveryFee = gccFee(c, weightKg);
      deliveryDays = c.days;
      if (settings.gcc.freeOver > 0 && after >= settings.gcc.freeOver) deliveryFee = 0;
    }
  }
  const total = r2(after + giftWrapFee + deliveryFee);

  return {
    ok: errors.length === 0,
    errors,
    items,
    subtotal,
    traysFee: r2(traysFee),
    giftWrapFee,
    discount,
    discountCode,
    discountError,
    pointsBalance,
    pointsUsed,
    pointsDiscount,
    pointsValuePer100: loyalty.enabled ? loyalty.valuePer100 : 0,
    deliveryFee,
    deliveryDays,
    weightKg,
    countryOk,
    total,
    needs,
  };
}
