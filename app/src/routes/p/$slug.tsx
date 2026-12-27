import { Link, createFileRoute, notFound } from "@tanstack/react-router";
import { useRef, useState, type ReactNode } from "react";

import { ProductCard, WishButton } from "../../components/store";
import { useCart } from "../../lib/cart";
import { useLang, useMoney, useT } from "../../lib/i18n";
import { getProduct } from "../../lib/store.functions";
import { CATEGORIES, SEO_NAMES, SITE_URL, money, pick } from "../../lib/site";
import { useComingSoon } from "../../lib/coming-soon";

export const Route = createFileRoute("/p/$slug")({
  loader: async ({ params }) => {
    const r = await getProduct({ data: { slug: params.slug } });
    if (!r) throw notFound();
    return r;
  },
  head: ({ loaderData, params, match }) => {
    if (!loaderData) return {};
    const lang = (match as { context?: { lang?: string } }).context?.lang === "en" ? "en" : "ar";
    const p = loaderData.product;
    const url = `${SITE_URL}/p/${params.slug}`;
    const img = p.image.startsWith("http") ? p.image : `${SITE_URL}${p.image}`;
    const cat = CATEGORIES.find((c) => c.id === p.category);
    const prices = p.variants.map((v) => v.price);
    const from = prices.length ? Math.min(...prices) : 0;
    const honey = p.category === "honey";
    const kw = SEO_NAMES[p.slug];
    const title =
      lang === "en"
        ? `${p.name_en}${honey ? " in Qatar" : ""} | Suhail Honey | ${p.name_ar}`
        : `${p.name_ar}${honey ? " الأصلي في قطر" : ""} | سهيل للعسل | ${p.name_en}`;
    const desc =
      lang === "en"
        ? `Buy ${p.name_en} from Suhail Honey, Qatar. ${p.desc_en.slice(0, 100)} From QAR ${from}. Delivery across Qatar and the GCC.`
        : `اشتر ${p.name_ar} من سهيل للعسل في قطر. ${p.desc_ar.slice(0, 100)} ابتداء من ${from} ر.ق. توصيل لكل قطر والخليج.`;
    const gallery = (p.gallery ?? "").split("\n").filter(Boolean).map((g) => (g.startsWith("http") ? g : `${SITE_URL}${g}`));
    const year = new Date().getFullYear();
    return {
      meta: [
        { title },
        { name: "description", content: desc },
        ...(kw ? [{ name: "keywords", content: [p.name_ar, p.name_en, ...kw, "سهيل للعسل", "Suhail Honey", "عسل قطر"].join(", ") }] : []),
        { property: "og:title", content: title },
        { property: "og:description", content: desc },
        { property: "og:image", content: img },
        { property: "og:type", content: "product" },
        { property: "product:price:amount", content: String(from) },
        { property: "product:price:currency", content: "QAR" },
      ],
      scripts: [
        {
          type: "application/ld+json",
          children: JSON.stringify({
            "@context": "https://schema.org",
            "@graph": [
              {
                "@type": "Product",
                "@id": `${url}#product`,
                name: lang === "en" ? p.name_en : p.name_ar,
                alternateName: [lang === "en" ? p.name_ar : p.name_en, ...(kw ?? [])],
                description: lang === "en" ? p.desc_en : p.desc_ar,
                image: [img, ...gallery],
                url,
                sku: p.variants[0]?.sku || p.slug,
                category: cat?.en,
                brand: { "@type": "Brand", name: "Suhail", alternateName: "سهيل" },
                offers: p.variants.map((v) => ({
                  "@type": "Offer",
                  name: `${p.name_en} ${v.label_en}`,
                  sku: v.sku || `${p.slug}-${v.id}`,
                  price: v.price,
                  priceCurrency: "QAR",
                  priceValidUntil: `${year + 1}-12-31`,
                  url,
                  itemCondition: "https://schema.org/NewCondition",
                  availability: v.stock > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
                  seller: { "@id": `${SITE_URL}/#store` },
                  shippingDetails: {
                    "@type": "OfferShippingDetails",
                    shippingDestination: { "@type": "DefinedRegion", addressCountry: "QA" },
                    deliveryTime: {
                      "@type": "ShippingDeliveryTime",
                      handlingTime: { "@type": "QuantitativeValue", minValue: 0, maxValue: 1, unitCode: "DAY" },
                      transitTime: { "@type": "QuantitativeValue", minValue: 1, maxValue: 3, unitCode: "DAY" },
                    },
                  },
                  hasMerchantReturnPolicy: {
                    "@type": "MerchantReturnPolicy",
                    applicableCountry: "QA",
                    returnPolicyCategory: "https://schema.org/MerchantReturnFiniteReturnWindow",
                    merchantReturnDays: 7,
                    returnMethod: "https://schema.org/ReturnByMail",
                    returnFees: "https://schema.org/FreeReturn",
                  },
                })),
              },
              {
                "@type": "BreadcrumbList",
                itemListElement: [
                  { "@type": "ListItem", position: 1, name: lang === "en" ? "Home" : "الرئيسية", item: `${SITE_URL}/` },
                  ...(cat ? [{ "@type": "ListItem", position: 2, name: lang === "en" ? cat.en : cat.ar, item: `${SITE_URL}/c/${cat.id}` }] : []),
                  { "@type": "ListItem", position: cat ? 3 : 2, name: lang === "en" ? p.name_en : p.name_ar, item: url },
                ],
              },
            ],
          }),
        },
      ],
    };
  },
  component: ProductPage,
});

function ProductPage() {
  const { product: p, related } = Route.useLoaderData();
  const lang = useLang();
  const fmt = useMoney();
  const t = useT();
  const { addItem } = useCart();
  const firstAvail = p.variants.find((v) => v.stock > 0) ?? p.variants[0];
  const [vid, setVid] = useState(firstAvail?.id ?? 0);
  const [qty, setQty] = useState(1);
  const v = p.variants.find((x) => x.id === vid) ?? firstAvail;
  const cat = CATEGORIES.find((c) => c.id === p.category);
  const { isSoon } = useComingSoon();
  const soon = isSoon(p.category);
  const soldOut = soon || !v || v.stock <= 0;
  const maxQty = v ? Math.max(1, Math.min(50, v.stock)) : 1;

  return (
    <>
      <div className="mx-auto max-w-7xl px-4 pt-8 md:px-8">
        <nav className="text-sm text-muted" aria-label="breadcrumb">
          <Link to="/" className="hover:text-goldhi">{pick(lang, "الرئيسية", "Home")}</Link>
          <span className="mx-2">/</span>
          {cat ? (
            <Link to="/c/$category" params={{ category: cat.id }} className="hover:text-goldhi">
              {pick(lang, cat.ar, cat.en)}
            </Link>
          ) : null}
        </nav>
        <div className="mt-6 grid gap-10 md:grid-cols-[1.1fr_1fr] md:gap-16">
          <div className={soon ? "opacity-70 grayscale" : ""}>
            <Gallery images={[p.image, ...(p.gallery ?? "").split("\n").filter(Boolean)]} name={pick(lang, p.name_ar, p.name_en)} lang={lang}>
              <WishButton productId={p.id} className="absolute end-4 top-4 h-12 w-12" />
              {soon ? <span className="absolute start-4 top-4 rounded-full bg-gold px-4 py-1.5 text-sm font-semibold text-ground">{t("coming_soon")}</span> : null}
            </Gallery>
          </div>
          <div className="flex flex-col">
            <h1 className="font-display text-4xl leading-tight text-cream md:text-5xl">{pick(lang, p.name_ar, p.name_en)}</h1>
            <p className="mt-1 text-muted">{pick(lang, p.name_en, p.name_ar)}</p>
            <div className="mt-6 flex items-baseline gap-3">
              <span className="text-3xl text-goldhi">{v ? fmt(v.price) : ""}</span>
              {v?.compare_at && v.compare_at > v.price ? (
                <span className="text-lg text-muted line-through">{fmt(v.compare_at)}</span>
              ) : null}
            </div>

            {p.variants.length > 1 ? (
              <fieldset className="mt-8">
                <legend className="text-sm text-cream/90">{t("size")}</legend>
                <div className="mt-3 flex flex-wrap gap-2">
                  {p.variants.map((x) => (
                    <button
                      key={x.id}
                      type="button"
                      onClick={() => {
                        setVid(x.id);
                        setQty(1);
                      }}
                      aria-pressed={x.id === v?.id}
                      disabled={x.stock <= 0}
                      className={`rounded-xl border px-5 py-2.5 text-sm transition disabled:cursor-not-allowed disabled:opacity-35 ${
                        x.id === v?.id ? "border-gold bg-gold/10 text-goldhi" : "border-gold/25 text-cream hover:border-gold/60"
                      }`}
                    >
                      <bdi>{pick(lang, x.label_ar, x.label_en)}</bdi>
                      <span className="ms-2 text-muted"><bdi>{fmt(x.price)}</bdi></span>
                    </button>
                  ))}
                </div>
              </fieldset>
            ) : null}

            <div className="mt-8 flex items-stretch gap-3">
              <div className="flex items-center rounded-xl border border-gold/25" role="group" aria-label={t("qty")}>
                <button type="button" onClick={() => setQty((q) => Math.max(1, q - 1))} className="px-4 py-3 text-xl text-cream" aria-label="-">
                  -
                </button>
                <span className="min-w-8 text-center tabular-nums">{qty}</span>
                <button type="button" onClick={() => setQty((q) => Math.min(maxQty, q + 1))} className="px-4 py-3 text-xl text-cream" aria-label="+">
                  +
                </button>
              </div>
              <button
                type="button"
                disabled={soldOut}
                onClick={() => v && addItem(p, v, qty)}
                className="flex-1 rounded-xl bg-gold py-3.5 text-base font-semibold text-ground transition hover:bg-goldhi active:translate-y-[1px] disabled:bg-surface disabled:text-muted"
              >
                {soon ? t("coming_soon") : soldOut ? t("sold_out") : t("add")}
              </button>
            </div>
            {v && v.stock > 0 && v.stock <= 5 ? <p className="mt-3 text-sm text-goldhi">{t("only_left")}</p> : null}

            <div className="mt-10 border-t border-gold/15 pt-6">
              <h2 className="text-sm font-semibold text-gold">{t("desc")}</h2>
              <p className="mt-3 max-w-[60ch] leading-loose text-cream/85">{pick(lang, p.desc_ar, p.desc_en)}</p>
              {ARTICLE_SLUGS.has(p.slug) || ARTICLE_FOR[p.slug] ? (
                <Link to="/blog/$slug" params={{ slug: `about-${ARTICLE_FOR[p.slug] ?? p.slug}` }} className="mt-4 inline-block border-b border-gold pb-0.5 text-sm text-goldhi">
                  {pick(lang, `اقرأ عن ${p.name_ar}: مصدره وطعمه وطرق تقديمه`, `Read about ${p.name_en}: source, taste and serving ideas`)}
                </Link>
              ) : null}
            </div>
            <ul className="mt-8 space-y-3 text-sm text-cream/80">
              <li className="flex items-center gap-3">
                <img src="/assets/icons/delivery.png" alt="" width={160} height={160} className="h-7 w-7" />
                {t("trust_delivery")}. {t("trust_delivery_d")}
              </li>
              <li className="flex items-center gap-3">
                <img src="/assets/icons/cash.png" alt="" width={160} height={160} className="h-7 w-7" />
                {t("trust_cod")}
              </li>
              <li className="flex items-center gap-3">
                <img src="/assets/icons/returns.png" alt="" width={160} height={160} className="h-7 w-7" />
                {t("trust_returns_d")}
              </li>
            </ul>
          </div>
        </div>
      </div>
      {related.length ? (
        <section className="mx-auto max-w-7xl px-4 pt-24 md:px-8">
          <h2 className="font-display text-3xl text-cream">{t("related")}</h2>
          <div className="mt-8 grid grid-cols-2 gap-x-5 gap-y-10 md:grid-cols-4">
            {related.map((r) => (
              <ProductCard key={r.id} p={r} />
            ))}
          </div>
        </section>
      ) : null}
    </>
  );
}

const ARTICLE_FOR: Record<string, string> = { "anzar-turkish-honey": "anzer-honey", "p-my071hw8": "osaimi-sidr-honey", "anzer-honey": "anzer-honey", "wildflower-honey": "wildflower-honey", "american-wildflower-honey": "wildflower-honey", "annual-honey": "annual-honey", "suhail-thyme-blend": "suhail-thyme-blend", "jijan-honey": "jijan-honey" };

const ARTICLE_SLUGS = new Set(["sidr-honey", "samar-honey", "luban-honey", "tuf-honey", "sarb-honey", "gum-arabic-honey", "arabic-comb-honey", "sal-honey", "marar-honey", "aloe-honey", "majra-honey", "eucalyptus-honey", "parsley-honey", "arugula-honey"]);

const GALLERY_ALT = [
  ["", ""],
  ["بطاقة تعريف العسل: المصدر واللون والقوام والطعم", "Honey profile: source, colour, texture and taste"],
  ["شهادة أصالة من سهيل للعسل", "Suhail certificate of authenticity"],
];

function Gallery({ images, name, lang, children }: { images: string[]; name: string; lang: "ar" | "en"; children?: ReactNode }) {
  const [i, setI] = useState(0);
  const track = useRef<HTMLDivElement>(null);
  const go = (n: number) => {
    setI(n);
    const el = track.current;
    if (el) el.scrollTo({ left: (lang === "ar" ? -1 : 1) * n * el.clientWidth, behavior: "smooth" });
  };
  const alt = (k: number) => (k === 0 ? name : `${name}: ${pick(lang, GALLERY_ALT[k]?.[0] || "صورة إضافية", GALLERY_ALT[k]?.[1] || "Extra photo")}`);
  return (
    <div>
      <div className="relative overflow-hidden rounded-3xl bg-blush">
        <div
          ref={track}
          onScroll={(e) => {
            const el = e.currentTarget;
            const n = Math.round(Math.abs(el.scrollLeft) / el.clientWidth);
            if (n !== i) setI(n);
          }}
          className="flex snap-x snap-mandatory overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {images.map((src, k) => (
            <img key={src + k} src={src} alt={alt(k)} width={900} height={900} loading={k ? "lazy" : "eager"} className="aspect-square w-full shrink-0 snap-center object-cover" />
          ))}
        </div>
        {children}
        {images.length > 1 ? (
          <div className="pointer-events-none absolute inset-x-0 bottom-3 flex justify-center gap-1.5 md:hidden">
            {images.map((_, k) => <span key={k} className={`h-1.5 rounded-full transition-all ${k === i ? "w-5 bg-gold" : "w-1.5 bg-ground/40"}`} />)}
          </div>
        ) : null}
      </div>
      {images.length > 1 ? (
        <div className="mt-3 flex gap-3">
          {images.map((src, k) => (
            <button key={src + k} type="button" onClick={() => go(k)} aria-label={alt(k)} aria-current={k === i} className={`h-20 w-20 overflow-hidden rounded-xl border-2 transition md:h-24 md:w-24 ${k === i ? "border-gold" : "border-transparent opacity-70 hover:opacity-100"}`}>
              <img src={src} alt="" width={96} height={96} loading="lazy" className="h-full w-full object-cover" />
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
