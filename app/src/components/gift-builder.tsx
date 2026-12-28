import { useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { GiftBox3D } from "./gift-box-3d";
import { PageTitle, inputCls } from "./store";
import { useCart, type GiftPiece } from "../lib/cart";
import { useComingSoon } from "../lib/coming-soon";
import { useLang, useMoney, useT } from "../lib/i18n";
import type { listProducts } from "../lib/store.functions";
import { TRAYS, is250, money, pick, vipTrays, type CategoryId, type TrayId } from "../lib/site";
import type { GiftVip } from "../lib/site";

type Products = Awaited<ReturnType<typeof listProducts>>;

export function GiftBuilder({ products, giftVip, vip = false, initialSlug }: { products: Products; giftVip: GiftVip; vip?: boolean; initialSlug?: string }) {
  const boxes = vip ? vipTrays(giftVip) : TRAYS;
  const t = useT();
  const lang = useLang();
  const fmt = useMoney();
  const navigate = useNavigate();
  const { addGift } = useCart();
  const { live: liveCats, isSoon } = useComingSoon();
  const [step, setStep] = useState(0);
  const [trayId, setTrayId] = useState<TrayId>(vip ? "vvip" : "medium");
  const [slots, setSlots] = useState<GiftPiece[]>(() => {
    const p = initialSlug && !vip ? products.find((x) => x.slug === initialSlug) : undefined;
    const v = p?.variants.filter((x) => x.stock > 0).sort((a, b) => a.price - b.price)[0];
    return p && v ? [{ variantId: v.id, productId: p.id, name_ar: p.name_ar, name_en: p.name_en, label_ar: v.label_ar, label_en: v.label_en, price: v.price, image: p.image }] : [];
  });
  const [cat, setCat] = useState<CategoryId>("honey");
  const [message, setMessage] = useState("");
  const tray = boxes.find((x) => x.id === trayId) ?? boxes[0] ?? TRAYS[0];
  const fixed = !!tray.fixed;
  const total = fixed ? tray.price : tray.price + slots.reduce((s, p) => s + p.price, 0);
  const steps = [t("step_tray"), t("step_items"), t("step_card"), t("step_review")];

  const jarFor = (p: (typeof products)[number] | undefined) =>
    p?.variants.filter((x) => x.stock > 0 && (!fixed || is250(x.label_en))).sort((a, b) => a.price - b.price)[0];
  const choose = (pid: number) => {
    if (slots.length >= tray.slots) return;
    if (fixed && slots.some((x) => x.productId === pid)) return; // VIP: one jar of each honey
    const p = products.find((x) => x.id === pid);
    const v = jarFor(p);
    if (!p || !v) return;
    setSlots((s) => [...s, { variantId: v.id, productId: p.id, name_ar: p.name_ar, name_en: p.name_en, label_ar: v.label_ar, label_en: v.label_en, price: v.price, image: p.image }]);
  };

  return (
    <>
      <PageTitle title={vip ? pick(lang, "هدايا VIP", "VIP gifts") : t("gift_title")} sub={vip ? pick(lang, "صناديق فاخرة بأربع علب من اختيارك (250 غ) وبسعر ثابت مهما كان نوع العسل.", "Luxury boxes with 4 jars of your choice (250 g) at one set price, whatever the honey.") : t("gift_sub")} />
      <div className="mx-auto max-w-7xl px-4 md:px-8">
        <ol className="mt-8 flex flex-wrap gap-2">
          {steps.map((s, i) => (
            <li key={s}>
              <button
                type="button"
                onClick={() => (i <= step || (i === 3 && slots.length) ? setStep(i) : undefined)}
                className={`rounded-full border px-4 py-2 text-sm ${i === step ? "border-gold bg-gold text-ground" : i < step ? "border-gold/50 text-goldhi" : "border-gold/15 text-muted"}`}
              >
                {i + 1}. {s}
              </button>
            </li>
          ))}
        </ol>

        <div className="mt-10 grid gap-10 pb-48 md:grid-cols-[1.5fr_1fr] md:pb-0">
          <div>
            {step === 0 ? (
              <div className={vip ? "grid gap-6" : "grid gap-4 sm:grid-cols-2"}>
                {boxes.map((x) => (
                  <div
                    key={x.id}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") (e.currentTarget as HTMLElement).click();
                    }}
                    onClick={() => {
                      setTrayId(x.id);
                      setSlots((s) => (!!x.fixed !== fixed ? [] : s.slice(0, x.slots)));
                    }}
                    className={`relative cursor-pointer overflow-hidden rounded-2xl border p-6 text-start transition ${x.id === trayId ? "border-gold bg-gold/10" : "border-gold/20 hover:border-gold/50"} ${x.fixed ? "bg-gradient-to-br from-gold/15 to-transparent" : ""}`}
                  >
                    {x.fixed ? <span className="absolute end-4 top-4 z-10 rounded-full bg-gold px-3 py-1 text-xs font-bold text-ground">{x.id.toUpperCase()}</span> : null}
                    {x.fixed ? <GiftBox3D kind={x.id === "vvip" ? "vvip" : "vip"} size={0.9} className="-mx-4 -mt-2 mb-2" /> : null}
                    {!x.fixed && x.image ? <img src={x.image} alt={pick(lang, `علبة سهيل الكحلية تتسع لـ ${x.slots} علب`, `Suhail navy gift box holding ${x.slots} jars`)} width={1200} height={900} loading="lazy" className="-mx-6 -mt-6 mb-4 aspect-[4/3] w-[calc(100%+3rem)] max-w-none object-cover" /> : null}
                    <div className="flex gap-1.5">
                      {Array.from({ length: x.slots }).map((_, i) => (
                        <span key={i} className="h-6 w-6 rounded-full border border-gold/60" />
                      ))}
                    </div>
                    <p className="mt-5 font-display text-2xl text-cream">{pick(lang, x.ar, x.en)}</p>
                    <p className="text-sm text-muted">
                      {x.fixed ? `${pick(lang, x.sub_ar ?? "", x.sub_en ?? "")} · ${fmt(x.price)}` : `${x.slots} ${pick(lang, "أماكن", "slots")} · ${fmt(x.price)}`}
                    </p>
                  </div>
                ))}
              </div>
            ) : null}

            {step === 1 ? (
              <>
                <div className="flex gap-2">
                  {liveCats.length > 1 && liveCats.map((c) => (
                    <button key={c.id} type="button" onClick={() => setCat(c.id)} className={`rounded-full px-4 py-2 text-sm ${cat === c.id ? "bg-cream text-ground" : "border border-gold/20 text-cream"}`}>
                      {pick(lang, c.ar, c.en)}
                    </button>
                  ))}
                </div>
                <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3">
                  {products
                    .filter((p) => p.category === cat && !isSoon(p.category) && p.slug !== "gift-set-classic")
                    .map((p) => {
                      const v = jarFor(p);
                      return (
                        <button
                          key={p.id}
                          type="button"
                          disabled={!v || slots.length >= tray.slots || (fixed && slots.some((x) => x.productId === p.id))}
                          onClick={() => choose(p.id)}
                          className="group text-start disabled:opacity-40"
                        >
                          <img src={p.image} alt="" loading="lazy" width={900} height={900} className="aspect-square w-full rounded-xl bg-blush object-cover transition group-hover:brightness-110" />
                          <p className="mt-2 text-sm text-cream">{pick(lang, p.name_ar, p.name_en)}</p>
                          <p className="text-xs text-muted">{v ? (fixed ? (slots.some((x) => x.productId === p.id) ? pick(lang, "✓ تمت إضافته (مرة واحدة لكل نوع)", "✓ Added (one of each)") : `${pick(lang, v.label_ar, v.label_en)} · ${pick(lang, "ضمن السعر الثابت", "Included")}`) : `${pick(lang, v.label_ar, v.label_en)} · ${fmt(v.price)}`) : t("sold_out")}</p>
                        </button>
                      );
                    })}
                </div>
              </>
            ) : null}

            {step === 2 ? (
              <div className="max-w-xl">
                <label htmlFor="g-msg" className="mb-2 block text-sm text-cream/90">{t("gift_msg")}</label>
                <textarea id="g-msg" rows={5} maxLength={300} value={message} onChange={(e) => setMessage(e.target.value)} className={inputCls} />
                <p className="mt-1 text-xs text-muted">{message.length}/300</p>
                <div className="mt-6 rounded-2xl bg-cream p-8 text-ground">
                  <img src="/assets/brand/logo-gold.png" alt="" width={700} height={850} className="mx-auto h-16 w-auto" />
                  <p className="mt-5 min-h-16 whitespace-pre-wrap text-center font-display text-xl leading-relaxed">{message || pick(lang, "رسالتك تظهر هنا", "Your message appears here")}</p>
                </div>
              </div>
            ) : null}

            {step === 3 ? (
              <div className="space-y-3">
                <p className="font-display text-2xl text-cream">{pick(lang, tray.ar, tray.en)}</p>
                <ul className="divide-y divide-gold/15 border-y border-gold/15">
                  <li className="flex items-center justify-between py-3 text-sm">
                    <span>{pick(lang, tray.ar, tray.en)} ({tray.slots} {pick(lang, "أماكن", "slots")})</span>
                    <span className="tabular-nums">{fmt(tray.price)}</span>
                  </li>
                  {slots.map((s, i) => (
                    <li key={i} className="flex items-center justify-between py-3 text-sm">
                      <span>{pick(lang, s.name_ar, s.name_en)} ({pick(lang, s.label_ar, s.label_en)})</span>
                      <span className="tabular-nums">{fixed ? pick(lang, "ضمن السعر", "Included") : fmt(s.price)}</span>
                    </li>
                  ))}
                  <li className="flex items-center justify-between py-3 font-semibold">
                    <span>{t("total")}</span>
                    <span className="tabular-nums text-goldhi">{fmt(total)}</span>
                  </li>
                </ul>
                {message ? <p className="italic text-cream/75">“{message}”</p> : null}
              </div>
            ) : null}
          </div>

          <aside className="fixed inset-x-0 bottom-0 z-30 rounded-t-2xl border-t border-gold/25 bg-navy p-4 shadow-[0_-10px_30px_rgba(0,0,0,.4)] md:sticky md:top-28 md:h-fit md:rounded-2xl md:border md:p-6 md:shadow-none">
            {tray.image ? <img src={tray.image} alt="" width={1200} height={900} className="mb-3 hidden aspect-[4/3] w-full rounded-xl object-cover md:block" /> : null}
            <p className="hidden text-sm text-gold md:block">{pick(lang, tray.ar, tray.en)}</p>
            <div className="flex gap-2 overflow-x-auto md:mt-4 md:grid md:grid-cols-2 md:gap-3 md:overflow-visible lg:max-w-[320px]">
              {Array.from({ length: tray.slots }).map((_, i) => {
                const s = slots[i];
                return s ? (
                  <button key={i} type="button" onClick={() => setSlots((cur) => cur.filter((_, j) => j !== i))} className="relative w-11 shrink-0 overflow-hidden rounded-lg md:w-auto md:rounded-xl" aria-label={`${t("remove")} ${pick(lang, s.name_ar, s.name_en)}`}>
                    <img src={s.image} alt="" width={900} height={900} className="aspect-square w-full bg-blush object-cover" />
                    <span className="absolute end-0.5 top-0.5 grid h-4 w-4 text-[10px] md:end-1.5 md:top-1.5 md:h-6 md:w-6 place-items-center rounded-full bg-ground/80 text-xs">×</span>
                  </button>
                ) : (
                  <div key={i} className="grid aspect-square w-11 shrink-0 place-items-center rounded-lg border border-dashed border-gold/40 p-1 text-center text-[10px] text-muted md:w-auto md:rounded-xl md:text-xs">
                    <span className="hidden md:inline">{t("empty_slot")}</span><span className="md:hidden">+</span>
                  </div>
                );
              })}
            </div>
            <p className="mt-2 flex justify-between text-base md:mt-5 md:text-lg">
              <span>{t("total")}</span>
              <span className="text-goldhi tabular-nums">{fmt(total)}</span>
            </p>
            <div className="mt-2 flex gap-3 md:mt-5">
              {step > 0 ? (
                <button type="button" onClick={() => setStep(step - 1)} className="rounded-xl border border-gold/30 px-4 py-3 text-sm">
                  {t("back")}
                </button>
              ) : null}
              {step < 3 ? (
                <button type="button" disabled={step === 1 && (!slots.length || (fixed && slots.length < tray.slots))} onClick={() => setStep(step + 1)} className="flex-1 rounded-xl bg-cream py-3 font-semibold text-ground disabled:opacity-40">
                  {t("next")}
                </button>
              ) : (
                <button
                  type="button"
                  disabled={!slots.length || (fixed && slots.length < tray.slots)}
                  onClick={() => {
                    addGift({ tray: tray.id, trayPrice: tray.price, items: fixed ? slots.map((s) => ({ ...s, price: 0 })) : slots, message });
                    void navigate({ to: "/cart" });
                  }}
                  className="flex-1 rounded-xl bg-gold py-3 font-semibold text-ground hover:bg-goldhi disabled:opacity-40"
                >
                  {t("add_gift")}
                </button>
              )}
            </div>
          </aside>
        </div>
      </div>
    </>
  );
}
