import { Link, createFileRoute, notFound } from "@tanstack/react-router";
import { useState } from "react";

import { ProductCard, WishButton } from "../../components/store";
import { useCart } from "../../lib/cart";
import { useLang, useMoney, useT } from "../../lib/i18n";
import { getProduct } from "../../lib/store.functions";
import { CATEGORIES, SITE_URL, money, pick } from "../../lib/site";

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
    const title =
      lang === "en"
        ? `${p.name_en} | Suhail Honey Qatar | ${p.name_ar}`
        : `${p.name_ar} | سهيل للعسل قطر | ${p.name_en}`;
    const desc =
      lang === "en"
        ? `${p.desc_en.slice(0, 120)} From QAR ${from}. Delivery across Qatar, cash on delivery.`
        : `${p.desc_ar.slice(0, 120)} ابتداء من ${from} ر.ق. توصيل لكل قطر والدفع عند الاستلام.`;
    const year = new Date().getFullYear();
    return {
      meta: [
        { title },
        { name: "description", content: desc },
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
                name: p.name_en,
                alternateName: p.name_ar,
                description: p.desc_en,
                image: [img],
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
  const soldOut = !v || v.stock <= 0;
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
          <div className="relative overflow-hidden rounded-3xl bg-blush">
            <img src={p.image} alt={pick(lang, p.name_ar, p.name_en)} width={900} height={900} className="aspect-square w-full object-cover" />
            <WishButton productId={p.id} className="absolute end-4 top-4 h-12 w-12" />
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
                {soldOut ? t("sold_out") : t("add")}
              </button>
            </div>
            {v && v.stock > 0 && v.stock <= 5 ? <p className="mt-3 text-sm text-goldhi">{t("only_left")}</p> : null}

            <div className="mt-10 border-t border-gold/15 pt-6">
              <h2 className="text-sm font-semibold text-gold">{t("desc")}</h2>
              <p className="mt-3 max-w-[60ch] leading-loose text-cream/85">{pick(lang, p.desc_ar, p.desc_en)}</p>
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
