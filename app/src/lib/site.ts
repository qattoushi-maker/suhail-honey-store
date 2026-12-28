// Shared, client-safe constants for the Suhail store.
export const SITE_URL = "https://suhailhoneys.com";
export const BRAND_AR = "سهيل";
export const BRAND_EN = "Suhail";
export const TAGLINE_AR = "في السماء دلالة وفي الأرض شفاء";
export const TAGLINE_EN = "A sign in the sky, a cure on earth";

export type Lang = "ar" | "en";

export type CategoryId = "honey" | "beauty" | "special";
export type HomeTileId = "honey" | "beauty" | "special" | "vip";
export const VIP_TILE = { id: "vip" as const, ar: "هدايا قيّمة", en: "VIP gifts", sub_ar: "باقة النخبة والباقة الملكية بسعر مميز", sub_en: "The Elite and Royal collections at a special price", image: "/assets/gift/vip-tile.jpg?v=4" };

export const CATEGORIES: {
  id: CategoryId;
  ar: string;
  en: string;
  sub_ar: string;
  sub_en: string;
  image: string;
}[] = [
  {
    id: "honey",
    ar: "عسل",
    en: "Honey",
    sub_ar: "سدر، سمر، لبان وتركيبات سهيل",
    sub_en: "Sidr, samar, frankincense and Suhail blends",
    image: "/assets/brand/cat-honey.jpg?v=1",
  },
  {
    id: "beauty",
    ar: "تجميل",
    en: "Beauty",
    sub_ar: "بشرة، شعر، جسم وعطور",
    sub_en: "Skin, hair, body and scent",
    image: "/assets/brand/cat-beauty.jpg?v=1",
  },
  {
    id: "special",
    ar: "منتجات خاصة",
    en: "Special",
    sub_ar: "أعشاب، زعفران وهدايا",
    sub_en: "Herbs, saffron and gifts",
    image: "/assets/brand/cat-special.jpg?v=1",
  },
];

export type TrayId = "small" | "medium" | "large" | VipId;
export type VipId = "vip" | "vvip" | "vip_custom" | "vvip_custom";
export const VIP_IDS: VipId[] = ["vip", "vvip", "vip_custom", "vvip_custom"];
/** fixed: one set price, honeys chosen by the shop. pick4: the box price plus four different 250 g honeys the customer chooses. */
export type Tray = { id: TrayId; slots: number; price: number; ar: string; en: string; fixed?: boolean; pick4?: boolean; sub_ar?: string; sub_en?: string; image?: string };

/** Ordinary boxes: the box price plus the honey inside. */
export const TRAYS: Tray[] = [
  { id: "small", slots: 2, price: 25, ar: "علبة صغيرة", en: "Small box", image: "/assets/gift/box-2.jpg?v=1" },
  { id: "medium", slots: 3, price: 40, ar: "علبة متوسطة", en: "Medium box", image: "/assets/gift/box-3.jpg?v=1" },
];

/** VIP boxes: one set price whatever honey goes in. Prices come from admin Settings (0 = hidden). */
export type VipBoxText = { name_ar: string; name_en: string; sub_ar: string; sub_en: string };
export type GiftVip = {
  vip: number;
  vvip: number;
  /** Box price for the "choose your own honey" VIP and VVIP boxes (the honey is charged on top). */
  vip_custom?: number;
  vvip_custom?: number;
  text?: Partial<Record<VipId, Partial<VipBoxText>>>;
  hidden?: Partial<Record<VipId, boolean>>;
  /** The four honeys (product slugs) packed in each box, chosen by the shop. */
  contents?: Partial<Record<"vip" | "vvip", string[]>>;
};
export const VIP_DEFAULTS: Record<VipId, VipBoxText> = {
  vip: { name_ar: "باقة النخبة", name_en: "The Elite Collection", sub_ar: "أربعة من أندر أنواع العسل اخترناها لك بعناية، بسعر مميز", sub_en: "Four of our rarest honeys, chosen for you with care, at a special price" },
  vvip: { name_ar: "الباقة الملكية", name_en: "The Royal Collection", sub_ar: "صندوق فاخر بشاشة، فيه أربعة من أندر أنواع العسل اخترناها لك، بسعر مميز", sub_en: "A luxury box with a screen and four of our rarest honeys, chosen for you, at a special price" },
  vip_custom: { name_ar: "صندوق VIP على ذوقك", name_en: "VIP box, your way", sub_ar: "اختر أربعة أنواع من العسل، والسعر حسب اختيارك", sub_en: "Choose four honeys; the price follows your choice" },
  vvip_custom: { name_ar: "صندوق VVIP على ذوقك", name_en: "VVIP box, your way", sub_ar: "الصندوق الفاخر بالشاشة، تختار فيه أربعة أنواع والسعر حسب اختيارك", sub_en: "The luxury box with a screen; choose four honeys, the price follows your choice" },
};
/** Which physical box (and 3D model) a VIP option uses. */
export const vipKind = (id: TrayId): "vip" | "vvip" => (id === "vvip" || id === "vvip_custom" ? "vvip" : "vip");
/** The VIP boxes the shop sells: price above 0 and not hidden in admin. */
export function vipTrays(p: GiftVip | undefined, opts: { includeHidden?: boolean } = {}): Tray[] {
  const out: Tray[] = [];
  for (const id of VIP_IDS) {
    const price = p?.[id] ?? 0;
    if (!(price > 0)) continue;
    if (p?.hidden?.[id] && !opts.includeHidden) continue;
    const t = { ...VIP_DEFAULTS[id], ...Object.fromEntries(Object.entries(p?.text?.[id] ?? {}).filter(([, v]) => v)) } as VipBoxText;
    const custom = id.endsWith("_custom");
    out.push({ id, slots: 4, price, fixed: !custom, pick4: custom, ar: t.name_ar, en: t.name_en, sub_ar: t.sub_ar, sub_en: t.sub_en, image: `/assets/gift/${vipKind(id)}.jpg` });
  }
  return out;
}

/** VIP boxes hold 250 g jars only. */
export const is250 = (labelEn: string) => /^\s*250\s*g\b/i.test(labelEn || "");

/** Every box a gift can use, including old carts that still hold a large box. */
export function allTrays(p: GiftVip | undefined, includeHidden = true): Tray[] {
  return [...TRAYS, { id: "large", slots: 4, price: 55, ar: "علبة كبيرة", en: "Large box" }, ...vipTrays(p, { includeHidden })];
}

export const ORDER_STATUSES = [
  "new",
  "confirmed",
  "preparing",
  "out_for_delivery",
  "delivered",
  "cancelled",
  "returned",
] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const STATUS_LABELS: Record<OrderStatus, { ar: string; en: string }> = {
  new: { ar: "جديد", en: "New" },
  confirmed: { ar: "مؤكد", en: "Confirmed" },
  preparing: { ar: "قيد التجهيز", en: "Preparing" },
  out_for_delivery: { ar: "مع المندوب", en: "Out for delivery" },
  delivered: { ar: "تم التوصيل", en: "Delivered" },
  cancelled: { ar: "ملغي", en: "Cancelled" },
  returned: { ar: "مرتجع", en: "Returned" },
};

export const SLOTS: { id: string; ar: string; en: string }[] = [
  { id: "morning", ar: "صباحًا من 9 إلى 12", en: "Morning (9 - 12)" },
  { id: "afternoon", ar: "عصرًا من 2 إلى 5", en: "Afternoon (2 - 5)" },
  { id: "evening", ar: "مساءً من 6 إلى 9", en: "Evening (6 - 9)" },
];

export type Zone = { id: string; ar: string; en: string; fee: number };

export type GccCountry = {
  id: "SA" | "AE" | "KW" | "BH" | "OM";
  ar: string;
  en: string;
  dial: string;
  enabled: boolean;
  base: number; // QAR for the first kg
  perKg: number; // QAR for each extra kg
  days: string; // e.g. "2-4"
};

export const GCC_DEFAULTS: GccCountry[] = [
  { id: "SA", ar: "السعودية", en: "Saudi Arabia", dial: "+966", enabled: true, base: 55, perKg: 20, days: "2-4" },
  { id: "AE", ar: "الإمارات", en: "UAE", dial: "+971", enabled: true, base: 55, perKg: 20, days: "2-3" },
  { id: "KW", ar: "الكويت", en: "Kuwait", dial: "+965", enabled: true, base: 60, perKg: 20, days: "2-4" },
  { id: "BH", ar: "البحرين", en: "Bahrain", dial: "+973", enabled: true, base: 50, perKg: 18, days: "2-3" },
  { id: "OM", ar: "عُمان", en: "Oman", dial: "+968", enabled: true, base: 60, perKg: 20, days: "3-5" },
];

export type GccSettings = { enabled: boolean; freeOver: number; packagingKg: number; countries: GccCountry[] };

export const QATAR = { id: "QA", ar: "قطر", en: "Qatar", dial: "+974" } as const;

/** Rough shipping weight (kg) of one unit, read from its size label: "250 g", "1 kg", "100 ml". */
export function unitWeightKg(labelEn: string): number {
  const m = /([\d.]+)\s*(kg|g|ml|l)\b/i.exec(labelEn || "");
  if (!m) return 0.6;
  const n = Number(m[1]);
  const u = m[2].toLowerCase();
  const kg = u === "kg" || u === "l" ? n : n / 1000;
  // glass jar / bottle adds weight
  return Math.round((kg * 1.35 + 0.05) * 100) / 100;
}

export function gccFee(c: GccCountry, weightKg: number): number {
  const extra = Math.max(0, Math.ceil(weightKg - 1));
  return Math.round((c.base + extra * c.perKg) * 100) / 100;
}

export type PublicSettings = {
  whatsapp: string;
  email: string;
  freeDeliveryOver: number;
  giftWrapFee: number;
  zones: Zone[];
  announcement_ar: string;
  announcement_en: string;
  cardPayments: boolean;
  gcc: GccSettings;
  hours_ar: string;
  hours_en: string;
  address_ar: string;
  address_en: string;
  /** Categories shown greyed out with "coming soon"; they cannot be ordered. */
  comingSoon: CategoryId[];
  /** Tiles hidden from "Shop by category" on the homepage. */
  homeHidden?: HomeTileId[];
  /** Set prices of the VIP gift boxes (0 hides a box). */
  giftVip: GiftVip;
  /** Suhail points: points per 1 QAR on delivered orders, and QAR value of 100 points. */
  loyalty?: { enabled: boolean; perQar: number; valuePer100: number };
  /** Google Analytics 4 measurement id (G-...) and Meta Pixel id. Empty = off. */
  analytics?: { ga4: string; metaPixel: string };
};

export type StoreSettings = PublicSettings & { lowStock: number };

/** What the storefront is told about payments (no secrets). */
export type PaymentInfo = { cardReady: boolean; cardTest: boolean };

export const DEFAULT_SETTINGS: StoreSettings = {
  whatsapp: "",
  email: "",
  freeDeliveryOver: 500,
  giftWrapFee: 10,
  zones: [
    { id: "doha", ar: "الدوحة", en: "Doha", fee: 15 },
    { id: "wakrah", ar: "الوكرة", en: "Al Wakrah", fee: 15 },
    { id: "rayyan", ar: "الريان", en: "Al Rayyan", fee: 20 },
    { id: "lusail", ar: "لوسيل", en: "Lusail", fee: 20 },
    { id: "khor", ar: "الخور", en: "Al Khor", fee: 30 },
    { id: "other", ar: "مناطق أخرى", en: "Other areas", fee: 35 },
  ],
  announcement_ar: "توصيل مجاني داخل قطر للطلبات فوق 500 ر.ق",
  announcement_en: "Free delivery in Qatar on orders over QAR 500",
  cardPayments: true,
  gcc: { enabled: true, freeOver: 0, packagingKg: 0.4, countries: GCC_DEFAULTS },
  hours_ar: "السبت إلى الخميس، 9 صباحا إلى 9 مساء",
  hours_en: "Saturday to Thursday, 9am to 9pm",
  address_ar: "سوق واقف الوكرة، قطر",
  address_en: "Souq Waqif Al Wakrah, Qatar",
  comingSoon: ["beauty", "special"],
  giftVip: { vip: 0, vvip: 0 },
  loyalty: { enabled: true, perQar: 1, valuePer100: 5 },
  lowStock: 5,
};

export type Variant = {
  id: number;
  product_id: number;
  label_ar: string;
  label_en: string;
  price: number;
  compare_at: number | null;
  stock: number;
  sku: string | null;
  sort: number;
  active: number;
};

export type Product = {
  id: number;
  slug: string;
  category: CategoryId;
  name_ar: string;
  name_en: string;
  desc_ar: string;
  desc_en: string;
  image: string;
  gallery?: string;
  tags: string;
  featured: number;
  active: number;
  sort: number;
  created_at: string;
  variants: Variant[];
};

export function pick<T>(lang: Lang, ar: T, en: T): T {
  return lang === "ar" ? ar : en;
}

export function money(n: number, lang: Lang): string {
  const v = Math.round(n * 100) / 100;
  const s = Number.isInteger(v) ? String(v) : v.toFixed(2);
  return lang === "ar" ? `${s} ر.ق` : `QAR ${s}`;
}

/** GCC currencies are pegged to the US dollar, so these fixed rates (per 1 QAR) stay accurate. */
export const CURRENCIES = {
  QAR: { rate: 1, dp: 2, ar: "ر.ق", en: "QAR" },
  SAR: { rate: 1.0302, dp: 2, ar: "ر.س", en: "SAR" },
  AED: { rate: 1.0089, dp: 2, ar: "د.إ", en: "AED" },
  KWD: { rate: 0.0844, dp: 3, ar: "د.ك", en: "KWD" },
  BHD: { rate: 0.1033, dp: 3, ar: "د.ب", en: "BHD" },
  OMR: { rate: 0.1056, dp: 3, ar: "ر.ع", en: "OMR" },
} as const;
export type CurrencyCode = keyof typeof CURRENCIES;
export const COUNTRY_CURRENCY: Record<string, CurrencyCode> = { QA: "QAR", SA: "SAR", AE: "AED", KW: "KWD", BH: "BHD", OM: "OMR" };

export function toCurrency(qar: number, cur: CurrencyCode): number {
  const c = CURRENCIES[cur];
  const f = 10 ** c.dp;
  return Math.round(qar * c.rate * f) / f;
}

/** Formats an amount that is already in `cur`. */
export function moneyIn(n: number, cur: CurrencyCode, lang: Lang): string {
  const c = CURRENCIES[cur];
  const f = 10 ** c.dp;
  const v = Math.round(n * f) / f;
  const s = Number.isInteger(v) ? String(v) : v.toFixed(c.dp).replace(/0+$/, "").replace(/\.$/, "");
  return lang === "ar" ? `${s} ${c.ar}` : `${c.en} ${s}`;
}

/** Converts a QAR amount and formats it in `cur`. */
export function moneyAs(qar: number, cur: CurrencyCode, lang: Lang): string {
  return cur === "QAR" ? money(qar, lang) : moneyIn(toCurrency(qar, cur), cur, lang);
}

export function minPrice(p: Product): number {
  const active = p.variants.filter((v) => v.active);
  if (!active.length) return 0;
  return Math.min(...active.map((v) => v.price));
}

export function inStock(p: Product): boolean {
  return p.variants.some((v) => v.active && v.stock > 0);
}

export function waLink(number: string, text: string): string {
  const digits = number.replace(/\D/g, "");
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}

/** Other names people search for, per product (used in titles, keywords and structured data). */
export const SEO_NAMES: Record<string, string[]> = {
  "p-my071hw8": ["عسل سدر عصيمي", "عسل السدر العصيمي", "عسل عصيمي", "عسل سدر يمني", "عسل السدر اليمني", "Osaimi sidr honey", "Yemeni sidr honey", "Royal sidr honey"],
  "jijan-honey": ["عسل الجيجان", "عسل جيجان", "عسل الحلاب", "عسل حلاب", "Hallab honey", "عسل سوري", "عسل بري سوري", "عسل شامي", "Jijan honey", "Syrian wild honey"],
  "sidr-honey": ["عسل سدر", "عسل السدر الأصلي", "عسل سدر عماني", "عسل سدر قطر", "Sidr honey", "Sidr honey Qatar", "Omani sidr honey"],
  "samar-honey": ["عسل سمر", "عسل السمر الأصلي", "Samar honey", "Acacia honey", "Samar honey Qatar"],
  "luban-honey": ["عسل لبان", "عسل اللبان العماني", "Frankincense honey", "Luban honey"],
  "tuf-honey": ["عسل طوف", "عسل الطوف", "Tuf honey"],
  "sarb-honey": ["عسل صرب", "عسل الصرب", "Sarb honey", "Autumn sidr honey"],
  "gum-arabic-honey": ["عسل الصمغ العربي", "عسل صمغ", "عسل الهشاب", "Gum arabic honey", "Acacia gum honey"],
  "arabic-comb-honey": ["عسل مشط", "عسل المشط العربي", "Arabic comb honey"],
  "sal-honey": ["عسل صال", "عسل الصال", "Sal honey"],
  "marar-honey": ["عسل مرار", "عسل المرار", "Marar honey", "Bitter honey"],
  "aloe-honey": ["عسل صبر", "عسل الصبر", "عسل الصبار", "Aloe honey", "Sabr honey"],
  "majra-honey": ["عسل مجرى", "عسل المجرى", "Majra honey"],
  "eucalyptus-honey": ["عسل كاليتوس", "عسل الكافور", "عسل اليوكاليبتوس", "Eucalyptus honey"],
  "parsley-honey": ["عسل بقدونس", "عسل البقدونس", "Parsley honey"],
  "arugula-honey": ["عسل جرجير", "عسل الجرجير", "Arugula honey", "Rocket honey", "Jarjeer honey"],
  "wildflower-honey": ["عسل الأزهار البرية", "عسل الزهور البرية", "عسل خام", "عسل أمريكي", "Raw wildflower honey", "American wildflower honey", "Raw honey Qatar"],
  "anzer-honey": ["عسل أنزر", "عسل انزر", "عسل أنزر التركي", "عسل أنزار", "عسل انزار", "عسل تركي", "Anzer honey", "Anzer bal", "Turkish Anzer honey"],
  "suhail-thyme-blend": ["عسل بالزعتر", "عسل زعتر بري", "Thyme honey", "Honey with thyme"],
  "suhail-saffron-blend": ["عسل بالزعفران", "عسل زعفران", "Saffron honey", "Honey with saffron"],
};

export const isComingSoon = (c: string, list: readonly string[] = DEFAULT_SETTINGS.comingSoon) => list.includes(c);
