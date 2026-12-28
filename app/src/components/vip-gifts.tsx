import { useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { GiftBox3D } from "./gift-box-3d";
import { PageTitle, inputCls } from "./store";
import { useCart, type GiftPiece } from "../lib/cart";
import { useComingSoon } from "../lib/coming-soon";
import { useLang, useMoney, useT } from "../lib/i18n";
import type { listProducts } from "../lib/store.functions";
import { is250, pick, vipTrays, type Tray } from "../lib/site";
import type { GiftVip } from "../lib/site";

type Products = Awaited<ReturnType<typeof listProducts>>;
const isVBox = (b: Tray) => b.id === "vvip";

/**
 * VIP gifts: two large boxes. Tapping one opens a picker for its 4 jars
 * (250 g, one of each honey), a gift card message, then add to cart.
 */
export function VipGifts({ products, giftVip }: { products: Products; giftVip: GiftVip }) {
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
          <div className="mt-10 grid gap-6 md:grid-cols-2">
            {boxes.map((b) => (
              <div
                key={b.id}
                role="button"
                tabIndex={0}
                onClick={() => setOpenBox(b)}
                onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && setOpenBox(b)}
                className="group relative cursor-pointer overflow-hidden rounded-3xl border border-gold/30 bg-gradient-to-b from-gold/10 to-transparent p-6 transition hover:border-gold md:p-8"
              >
                <span className="absolute end-5 top-5 z-10 rounded-full bg-gold px-3 py-1 text-xs font-bold text-ground">{b.id.toUpperCase()}</span>
                <GiftBox3D kind={b.id === "vvip" ? "vvip" : "vip"} size={1.15} className="-mx-4" />
                <p className="mt-4 font-display text-3xl text-cream md:text-4xl">{pick(lang, b.ar, b.en)}</p>
                <p className="mt-1 text-muted">{pick(lang, b.sub_ar ?? "", b.sub_en ?? "")}</p>
                <div className="mt-5 flex items-center justify-between gap-4">
                  <span className="font-display text-2xl text-goldhi">{fmt(b.price)}</span>
                  <span className="rounded-xl bg-gold px-5 py-3 font-semibold text-ground group-hover:bg-goldhi">{pick(lang, "اختر محتويات الصندوق", "Choose what goes inside")}</span>
                </div>
              </div>
            ))}
          </div>
        )}
        <p className="mt-10 text-center text-sm text-cream/75">
          {pick(lang, "تحتاج عددا كبيرا من الهدايا لشركتك أو مناسبتك؟ ", "Need many gifts for your company or event? ")}
          <a href="/corporate-gifts" className="text-goldhi underline">{pick(lang, "اطلب عرض سعر لهدايا الشركات", "Ask for a corporate gifts quote")}</a>
        </p>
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
  const [screenMode, setScreenMode] = useState<"none" | "link" | "file">("none");
  const [link, setLink] = useState("");
  const [file, setFile] = useState<{ url: string; name: string } | null>(null);
  const [upBusy, setUpBusy] = useState(false);
  const [upErr, setUpErr] = useState("");
  const t = useT();
  const [step, setStep] = useState(0);
  const steps = isVBox(box) ? [pick(lang, "العسل", "Honey"), t("step_card"), pick(lang, "الشاشة", "Screen")] : [pick(lang, "العسل", "Honey"), t("step_card")];
  const last = steps.length - 1;
  const isV = box.id === "vvip";
  const linkOk = /^https?:\/\/\S+\.\S+/.test(link.trim());
  const screen = !isV ? "" : screenMode === "link" && linkOk ? link.trim() : screenMode === "file" && file ? file.url : "";

  const upload = async (f: File) => {
    setUpErr("");
    if (f.size > 25 * 1024 * 1024) return setUpErr(pick(lang, "الحجم الأقصى 25 ميغابايت. للملفات الأكبر ضع رابطا.", "Max 25 MB. For bigger files, paste a link."));
    setUpBusy(true);
    try {
      const res = await fetch("/api/gift-media", { method: "POST", headers: { "Content-Type": f.type || "application/octet-stream", "X-File-Name": encodeURIComponent(f.name) }, body: f });
      const j = (await res.json().catch(() => ({}))) as { url?: string; error?: string };
      if (!res.ok || !j.url) throw new Error(j.error || "upload");
      setFile({ url: j.url, name: f.name });
    } catch (e) {
      setUpErr((e as Error).message === "type" ? pick(lang, "نوع الملف غير مدعوم. استخدم صورة أو فيديو (MP4/MOV).", "Unsupported file. Use a photo or a video (MP4/MOV).") : pick(lang, "تعذر رفع الملف، حاول مرة أخرى أو ضع رابطا.", "Upload failed. Try again or paste a link."));
    } finally {
      setUpBusy(false);
    }
  };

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
    if (slots.length + 1 === box.slots) window.setTimeout(() => setStep(1), 350); // straight on to the message, like the normal gift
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
          <ol className="mb-5 flex flex-wrap gap-2">
            {steps.map((st, i) => (
              <li key={st}>
                <button type="button" onClick={() => (i === 0 || full ? setStep(i) : undefined)} className={`rounded-full border px-4 py-2 text-sm ${i === step ? "border-gold bg-gold text-ground" : i < step ? "border-gold/50 text-goldhi" : "border-gold/15 text-muted"}`}>
                  {i + 1}. {st}
                </button>
              </li>
            ))}
          </ol>
          {step === 0 ? (<>
          <p className="mb-3 font-display text-lg text-goldhi">{pick(lang, `اختر ${box.slots} أنواع مختلفة من العسل`, `Choose ${box.slots} different honeys`)}</p>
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
          </>) : null}
          {step === 1 ? (
            <div className="max-w-xl">
              <label htmlFor="vip-msg" className="mb-2 block text-sm text-cream/90">{t("gift_msg")}</label>
              <textarea id="vip-msg" rows={5} maxLength={300} value={message} onChange={(e) => setMessage(e.target.value)} className={inputCls} />
              <p className="mt-1 text-xs text-muted">{message.length}/300</p>
              <div className="mt-6 rounded-2xl bg-cream p-8 text-ground">
                <img src="/assets/brand/logo-gold.png" alt="" width={700} height={850} className="mx-auto h-16 w-auto" />
                <p className="mt-5 min-h-16 whitespace-pre-wrap text-center font-display text-xl leading-relaxed">{message || pick(lang, "رسالتك تظهر هنا", "Your message appears here")}</p>
              </div>
            </div>
          ) : null}
          {isV && step === 2 ? (
            <div className="rounded-2xl border border-gold/20 p-4">
              <p className="mb-1 font-display text-lg text-goldhi">{pick(lang, "فيديو أو صورة لشاشة الصندوق", "Video or photo for the box screen")}</p>
              <p className="mb-3 text-xs text-muted">{pick(lang, "نضع فيديو أو صورة من اختيارك على الشاشة داخل غطاء الصندوق قبل التسليم (اختياري).", "We load a video or photo of your choice onto the screen in the lid before delivery (optional).")}</p>
              <div className="flex flex-wrap gap-2">
                {([["none", "بدون", "None"], ["link", "رابط", "Link"], ["file", "رفع ملف", "Upload file"]] as const).map(([m, ar, en]) => (
                  <button key={m} type="button" onClick={() => setScreenMode(m)} className={`rounded-full px-4 py-2 text-sm ${screenMode === m ? "bg-gold text-ground" : "border border-gold/30 text-cream"}`}>{pick(lang, ar, en)}</button>
                ))}
              </div>
              {screenMode === "link" ? (
                <div className="mt-3">
                  <input type="url" inputMode="url" dir="ltr" value={link} onChange={(e) => setLink(e.target.value)} placeholder="https://youtube.com/… / drive.google.com/…" className={inputCls} />
                  {link && !linkOk ? <p className="mt-1 text-xs text-red-300">{pick(lang, "ضع رابطا كاملا يبدأ بـ https://", "Paste a full link starting with https://")}</p> : null}
                </div>
              ) : null}
              {screenMode === "file" ? (
                <div className="mt-3">
                  <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-gold/40 px-4 py-5 text-sm text-cream hover:bg-gold/5">
                    <input type="file" accept="image/*,video/*" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) void upload(f); e.target.value = ""; }} />
                    {upBusy ? pick(lang, "جار الرفع…", "Uploading…") : file ? `✓ ${file.name}` : pick(lang, "اختر صورة أو فيديو (حتى 25 ميغابايت)", "Choose a photo or video (up to 25 MB)")}
                  </label>
                  {upErr ? <p className="mt-1 text-xs text-red-300">{upErr}</p> : null}
                </div>
              ) : null}
            </div>
          ) : null}
        </div>

        <div className="flex items-center gap-3 border-t border-gold/15 px-5 py-4">
          <div className="flex gap-1.5">
            {Array.from({ length: box.slots }).map((_, i) => (
              <span key={i} className={`h-3 w-3 rounded-full ${i < slots.length ? "bg-gold" : "border border-gold/50"}`} />
            ))}
          </div>
          <span className="font-display text-xl text-goldhi">{fmt(box.price)}</span>
          <div className="ms-auto flex gap-2">
            {step > 0 ? (
              <button type="button" onClick={() => setStep(step - 1)} className="rounded-xl border border-gold/40 px-5 py-3 text-cream hover:bg-gold/10">{t("back")}</button>
            ) : null}
            {step < last ? (
              <button type="button" disabled={!full} onClick={() => setStep(step + 1)} className="rounded-xl bg-cream px-6 py-3 font-semibold text-ground hover:bg-goldhi disabled:opacity-40">
                {full ? t("next") : pick(lang, `اختر ${box.slots - slots.length} بعد`, `Pick ${box.slots - slots.length} more`)}
              </button>
            ) : (
              <button
                type="button"
                disabled={!full || upBusy}
                onClick={() => {
                  addGift({ tray: box.id, trayPrice: box.price, items: slots, message, screen });
                  void navigate({ to: "/cart" });
                }}
                className="rounded-xl bg-gold px-6 py-3 font-semibold text-ground hover:bg-goldhi disabled:opacity-40"
              >
                {t("add_gift")}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
