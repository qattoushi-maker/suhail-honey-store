import { Link, createFileRoute } from "@tanstack/react-router";
import { PageTitle } from "../components/store";
import { lineUnitPrice, useCart } from "../lib/cart";
import { useLang, useMoney, useT } from "../lib/i18n";
import { allTrays, money, pick } from "../lib/site";

export const Route = createFileRoute("/cart")({
  head: () => ({ meta: [{ title: "السلة | Cart | Suhail" }, { name: "robots", content: "noindex" }] }),
  component: CartPage,
});

function CartPage() {
  const t = useT();
  const lang = useLang();
  const fmt = useMoney();
  const { lines, subtotal, setQty, remove, ready } = useCart();

  if (ready && !lines.length) {
    return (
      <div className="mx-auto max-w-xl px-4 py-28 text-center">
        <img src="/assets/icons/comb.png" alt="" width={160} height={160} className="mx-auto h-16 w-16" />
        <h1 className="mt-6 font-display text-4xl text-cream">{t("cart_empty")}</h1>
        <p className="mt-2 text-muted">{t("cart_empty_d")}</p>
        <Link to="/c/$category" params={{ category: "honey" }} className="mt-8 inline-block border-b border-gold pb-0.5 text-goldhi">
          {t("continue_shopping")}
        </Link>
      </div>
    );
  }

  return (
    <>
      <PageTitle title={t("cart")} />
      <div className="mx-auto mt-10 grid max-w-7xl gap-10 px-4 md:grid-cols-[1.6fr_1fr] md:px-8">
        <ul className="divide-y divide-gold/15 border-y border-gold/15">
          {lines.map((l) => (
            <li key={l.key} className="flex gap-4 py-5">
              {l.kind === "item" ? (
                <img src={l.image} alt="" width={96} height={96} className="h-24 w-24 shrink-0 rounded-xl bg-blush object-cover" />
              ) : (
                <img src="/assets/brand/gift-tray.jpg?v=2" alt="" width={96} height={96} className="h-24 w-24 shrink-0 rounded-xl object-cover" />
              )}
              <div className="min-w-0 flex-1">
                {l.kind === "item" ? (
                  <>
                    <Link to="/p/$slug" params={{ slug: l.slug }} className="font-display text-xl text-cream hover:text-goldhi">
                      {pick(lang, l.name_ar, l.name_en)}
                    </Link>
                    <p className="text-sm text-muted">{pick(lang, l.label_ar, l.label_en)}</p>
                  </>
                ) : (
                  <>
                    <p className="font-display text-xl text-cream">
                      {t("gift_line")}: {pick(lang, allTrays({ vip: 1, vvip: 1, vip_custom: 1, vvip_custom: 1 }).find((x) => x.id === l.tray)?.ar ?? "", allTrays({ vip: 1, vvip: 1, vip_custom: 1, vvip_custom: 1 }).find((x) => x.id === l.tray)?.en ?? "")}
                    </p>
                    <ul className="mt-1 space-y-0.5 text-sm text-muted">
                      <li className="flex justify-between gap-3"><span>{l.tray === "vip" || l.tray === "vvip" ? pick(lang, "سعر الباقة", "Collection price") : pick(lang, "سعر العلبة", "Box price")}</span><bdi className="whitespace-nowrap tabular-nums">{fmt(l.trayPrice)}</bdi></li>
                      {l.items.map((i, k) => (
                        <li key={k} className="flex justify-between gap-3"><span>{pick(lang, i.name_ar, i.name_en)} <bdi className="whitespace-nowrap">({pick(lang, i.label_ar, i.label_en)})</bdi></span><bdi className="whitespace-nowrap tabular-nums">{l.tray === "vip" || l.tray === "vvip" ? pick(lang, "ضمن السعر", "Included") : fmt(i.price)}</bdi></li>
                      ))}
                    </ul>
                    {l.message ? <p className="mt-1 text-sm italic text-cream/70">“{l.message}”</p> : null}
                    {l.screen ? <p className="mt-1 text-xs text-goldhi">🎬 {lang === "ar" ? "محتوى للشاشة مرفق" : "Screen media attached"}</p> : null}
                  </>
                )}
                <div className="mt-3 flex items-center gap-4">
                  <div className="flex items-center rounded-lg border border-gold/25 text-sm">
                    <button type="button" className="px-3 py-1.5" onClick={() => setQty(l.key, l.qty - 1)} aria-label="-">-</button>
                    <span className="min-w-6 text-center tabular-nums">{l.qty}</span>
                    <button type="button" className="px-3 py-1.5" onClick={() => setQty(l.key, l.qty + 1)} aria-label="+">+</button>
                  </div>
                  <button type="button" onClick={() => remove(l.key)} className="text-sm text-muted underline underline-offset-4 hover:text-cream">
                    {t("remove")}
                  </button>
                </div>
              </div>
              <p className="shrink-0 text-goldhi tabular-nums">{fmt(lineUnitPrice(l) * l.qty)}</p>
            </li>
          ))}
        </ul>
        <aside className="h-fit rounded-2xl border border-gold/15 bg-navy p-6">
          <div className="flex justify-between text-lg">
            <span>{t("subtotal")}</span>
            <span className="text-goldhi tabular-nums">{fmt(subtotal)}</span>
          </div>
          <p className="mt-2 text-sm text-muted">{pick(lang, "رسوم التوصيل والخصومات تحسب في الخطوة التالية.", "Delivery and discounts are calculated at checkout.")}</p>
          <Link to="/checkout" className="mt-6 block rounded-xl bg-gold py-3.5 text-center font-semibold text-ground hover:bg-goldhi active:translate-y-[1px]">
            {t("checkout")}
          </Link>
          <Link to="/shop" className="mt-4 block text-center text-sm text-cream/75 hover:text-goldhi">
            {t("continue_shopping")}
          </Link>
        </aside>
      </div>
    </>
  );
}
