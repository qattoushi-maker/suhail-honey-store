import { useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { GiftBox3D } from "./gift-box-3d";
import { PageTitle, inputCls } from "./store";
import { useCart, type GiftPiece } from "../lib/cart";
import { useComingSoon } from "../lib/coming-soon";
import { useLang, useMoney } from "../lib/i18n";
import type { listProducts } from "../lib/store.functions";
import { is250, pick, vipTrays, type Tray } from "../lib/site";

type Products = Awaited<ReturnType<typeof listProducts>>;

/**
 * VIP gifts: two large boxes. Tapping one opens a picker for its 4 jars
 * (250 g, one of each honey), a gift card message, then add to cart.
 */
export function VipGifts({ products, giftVip }: { products: Products; giftVip: { vip: number; vvip: number } }) {
  const lang = useLang();
  const fmt = useMoney();
  const boxes = vipTrays(giftVip);
  const [openBox, setOpenBox] = useState<Tray | null>(null);

  return (
    <>
      <PageTitle
        title={pick(lang, "هدايا VIP", "VIP gifts")}
        sub={pick(lang, "صندوقان فاخران، لكل منهما سعر ثابت. اختر الصندوق ثم اختر أربعة أنواع مختلفة من العسل (250 غ).", "Two luxury boxes, each at one set price. Pick a box, then choose four different honeys (250 g).")}
      />
      <div className="mx-auto max-w-7xl px-4 pb-20 md:px-8">
        {boxes.length === 0 ? (
          <p className="mt-10 text-center text-muted">{pick(lang, "صناديق VIP غير متاحة حاليا.", "VIP boxes are not available right now.")}</p>
        ) : (
          <div className="mt-8 grid grid-cols-2 gap-3 md:mt-10 md:gap-6">
            {boxes.map((b) => (
              <div
                key={b.id}
                role="button"
                tabIndex={0}
                onClick={() => setOpenBox(b)}
                onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && setOpenBox(b)}
                className="group relative cursor-pointer overflow-hidden rounded-2xl border border-gold/30 bg-gradient-to-b from-gold/10 to-transparent p-3 transition hover:border-gold md:rounded-3xl md:p-8"
              >
                <span className="absolute end-3 top-3 z-10 rounded-full bg-gold px-2 py-0.5 text-[10px] md:end-5 md:top-5 md:px-3 md:py-1 md:text-xs font-bold text-ground">{b.id.toUpperCase()}</span>
                <GiftBox3D kind={b.id === "vvip" ? "vvip" : "vip"} size={1.15} className="-mx-2 md:-mx-4" />
                <p className="mt-2 font-display text-xl text-cream md:mt-4 md:text-4xl">{pick(lang, b.ar, b.en)}</p>
                <p className="mt-1 text-xs text-muted md:text-base">{pick(lang, b.sub_ar ?? "", b.sub_en ?? "")}</p>
                <div className="mt-3 flex flex-col items-stretch gap-2 md:mt-5 md:flex-row md:items-center md:justify-between md:gap-4">
                  <span className="font-display text-lg text-goldhi md:text-2xl">{fmt(b.price)}</span>
                  <span className="rounded-xl bg-gold px-3 py-2.5 text-center text-sm font-semibold text-ground group-hover:bg-goldhi md:px-5 md:py-3 md:text-base">{pick(lang, "اختر محتويات الصندوق", "Choose what goes inside")}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
      {openBox ? <Picker box={openBox} products={products} onClose={() => setOpenBox(null)} /> : null}
    </>
  );
}

function Picker({ box, products, onClose }: { box: Tray; products: Products; onClose: () => void }) {
  const lang = useLang();
  const fmt = useMoney();
  const navigate = useNavigate();
  const { addGift } = useCart();
  const { isSoon } = useComingSoon();
  const [slots, setSlots] = useState<GiftPiece[]>([]);
  const [message, setMessage] = useState("");

  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const esc = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", esc);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", esc);
    };
  }, [onClose]);

  const honeys = products.filter((p) => p.category === "honey" && !isSoon(p.category) && p.slug !== "gift-set-classic");
  const jar = (p: Products[number]) => p.variants.find((v) => v.stock > 0 && is250(v.label_en));
  const has = (pid: number) => slots.some((s) => s.productId === pid);
  const toggle = (p: Products[number]) => {
    if (has(p.id)) return setSlots((s) => s.filter((x) => x.productId !== p.id));
    const v = jar(p);
    if (!v || slots.length >= box.slots) return;
    setSlots((s) => [...s, { variantId: v.id, productId: p.id, name_ar: p.name_ar, name_en: p.name_en, label_ar: v.label_ar, label_en: v.label_en, price: 0, image: p.image }]);
  };
  const full = slots.length === box.slots;

  return (
    <div className="fixed inset-0 z-[80] flex items-end justify-center bg-black/70 backdrop-blur-sm md:items-center" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-t-3xl border border-gold/30 bg-ground md:rounded-3xl"
      >
        <div className="flex items-center justify-between gap-3 border-b border-gold/15 px-5 py-4">
          <div>
            <p className="font-display text-2xl text-cream">{pick(lang, box.ar, box.en)}</p>
            <p className="text-sm text-muted">
              {pick(lang, `اختر ${box.slots} أنواع مختلفة · 250 غ · ${slots.length}/${box.slots}`, `Pick ${box.slots} different honeys · 250 g · ${slots.length}/${box.slots}`)}
            </p>
          </div>
          <button type="button" onClick={onClose} aria-label={pick(lang, "إغلاق", "Close")} className="grid h-10 w-10 place-items-center rounded-full border border-gold/30 text-cream hover:bg-gold/10">✕</button>
        </div>

        <div className="overflow-y-auto px-5 py-5">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
            {honeys.map((p) => {
              const v = jar(p);
              const on = has(p.id);
              const off = !on && (!v || full);
              return (
                <button
                  key={p.id}
                  type="button"
                  disabled={off}
                  onClick={() => toggle(p)}
                  className={`relative rounded-2xl border p-2 text-start transition ${on ? "border-gold bg-gold/15" : "border-gold/15 hover:border-gold/50"} disabled:opacity-35`}
                >
                  {on ? <span className="absolute end-3 top-3 z-10 grid h-7 w-7 place-items-center rounded-full bg-gold text-sm font-bold text-ground">✓</span> : null}
                  <img src={p.image} alt="" loading="lazy" width={900} height={900} className="aspect-square w-full rounded-xl bg-blush object-cover" />
                  <p className="mt-2 text-sm leading-snug text-cream">{pick(lang, p.name_ar, p.name_en)}</p>
                  <p className="text-xs text-muted">{v ? pick(lang, "250 غ · ضمن السعر", "250 g · included") : pick(lang, "غير متوفر بحجم 250 غ", "No 250 g in stock")}</p>
                </button>
              );
            })}
          </div>
          <label htmlFor="vip-msg" className="mb-2 mt-6 block text-sm text-cream/90">{pick(lang, "رسالة بطاقة الإهداء (اختياري)", "Gift card message (optional)")}</label>
          <textarea id="vip-msg" rows={3} maxLength={300} value={message} onChange={(e) => setMessage(e.target.value)} className={inputCls} />
        </div>

        <div className="flex items-center gap-4 border-t border-gold/15 px-5 py-4">
          <div className="flex gap-1.5">
            {Array.from({ length: box.slots }).map((_, i) => (
              <span key={i} className={`h-3 w-3 rounded-full ${i < slots.length ? "bg-gold" : "border border-gold/50"}`} />
            ))}
          </div>
          <span className="font-display text-xl text-goldhi">{fmt(box.price)}</span>
          <button
            type="button"
            disabled={!full}
            onClick={() => {
              addGift({ tray: box.id, trayPrice: box.price, items: slots, message });
              void navigate({ to: "/cart" });
            }}
            className="ms-auto rounded-xl bg-gold px-6 py-3 font-semibold text-ground hover:bg-goldhi disabled:opacity-40"
          >
            {full ? pick(lang, "أضف إلى السلة", "Add to cart") : pick(lang, `اختر ${box.slots - slots.length} بعد`, `Pick ${box.slots - slots.length} more`)}
          </button>
        </div>
      </div>
    </div>
  );
}
