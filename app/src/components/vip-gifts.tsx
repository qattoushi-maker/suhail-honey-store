import { useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { GiftBox3D } from "./gift-box-3d";
import { PageTitle, inputCls } from "./store";
import { useCart, type GiftPiece } from "../lib/cart";
import { useComingSoon } from "../lib/coming-soon";
import { useLang, useMoney, useT } from "../lib/i18n";
import type { listProducts } from "../lib/store.functions";
import { is250, pick, vipKind, vipTrays, type Tray } from "../lib/site";
import type { GiftVip } from "../lib/site";

type Products = Awaited<ReturnType<typeof listProducts>>;
const isVBox = (b: Tray) => b.id === "vvip";

/** The four honeys the shop packs in a box (250 g each), or null when the box can't be sold right now. */
function boxContents(box: Tray, products: Products, giftVip: GiftVip): { pieces: GiftPiece[]; missing: boolean } {
  const slugs = giftVip.contents?.[box.id as "vip" | "vvip"] ?? [];
  const pieces: GiftPiece[] = [];
  let missing = slugs.length !== box.slots;
  for (const slug of slugs) {
    const p = products.find((x) => x.slug === slug);
    const v = p?.variants.find((x) => is250(x.label_en));
    if (!p || !v) {
      missing = true;
      continue;
    }
    if (v.stock <= 0) missing = true;
    pieces.push({ variantId: v.id, productId: p.id, name_ar: p.name_ar, name_en: p.name_en, label_ar: v.label_ar, label_en: v.label_en, price: 0, image: p.image });
  }
  return { pieces, missing };
}

/**
 * VIP gifts: two large boxes with a set price and four honeys the shop chooses.
 * Tapping one opens the gift card message (and, for VVIP, the screen video), then add to cart.
 */
export function VipGifts({ products, giftVip }: { products: Products; giftVip: GiftVip }) {
  const lang = useLang();
  const fmt = useMoney();
  const boxes = vipTrays(giftVip);
  const [openBox, setOpenBox] = useState<Tray | null>(null);
  const [view3d, setView3d] = useState<Record<string, boolean>>({});

  return (
    <>
      <PageTitle
        title={pick(lang, "هدايا VIP", "VIP gifts")}
        sub={pick(lang, "صناديق فاخرة تجمع أربعة من أندر أنواع العسل (250 غ لكل نوع): باقات اخترناها لك بسعر مميز، أو صندوق تصممه بنفسك.", "Luxury boxes holding four of our rarest honeys (250 g each): collections we chose for you at a special price, or a box you design yourself.")}
      />
      <div className="mx-auto max-w-7xl px-4 pb-20 md:px-8">
        {boxes.length === 0 ? (
          <p className="mt-10 text-center text-muted">{pick(lang, "صناديق VIP غير متاحة حاليا.", "VIP boxes are not available right now.")}</p>
        ) : (
          <>
          {([
            [boxes.filter((b) => b.fixed), pick(lang, "باقات سهيل بسعر مميز", "Suhail collections at a special price"), pick(lang, "اخترنا لك أربعة من أندر أنواع العسل بعناية.", "Four of our rarest honeys, chosen for you with care.")],
            [boxes.filter((b) => b.pick4), pick(lang, "صمّم صندوقك", "Design your box"), pick(lang, "اختر أربعة أنواع بنفسك، والسعر هو سعر الصندوق مع سعر العسل الذي تختاره.", "Pick four honeys yourself; the price is the box plus the honey you choose.")],
          ] as const).filter(([list]) => list.length).map(([list, head, note]) => (
          <section key={head} className="mt-10">
          <h2 className="font-display text-2xl text-goldhi md:text-3xl">{head}</h2>
          <p className="mt-1 text-sm text-muted">{note}</p>
          <div className="mt-5 grid gap-6 md:grid-cols-2">
            {list.map((b) => {
              const custom = !!b.pick4;
              const { pieces, missing } = custom ? { pieces: [] as GiftPiece[], missing: false } : boxContents(b, products, giftVip);
              const show3d = !!view3d[b.id];
              return (
                <div key={b.id} className="relative flex flex-col overflow-hidden rounded-3xl border border-gold/30 bg-gradient-to-b from-gold/10 to-transparent p-5 md:p-7">
                  <span className="absolute end-5 top-5 z-10 rounded-full bg-gold px-3 py-1 text-xs font-bold text-ground">{vipKind(b.id).toUpperCase()}</span>
                  <div className="relative overflow-hidden rounded-2xl">
                    {show3d ? (
                      <GiftBox3D kind={vipKind(b.id)} size={1.15} />
                    ) : (
                      <div className="relative">
                        <img src={`/assets/gift/${vipKind(b.id)}-real.jpg?v=3`} alt={pick(lang, b.ar, b.en)} width={1200} height={1200} className="aspect-square w-full object-cover" loading="lazy" />
                        {vipKind(b.id) === "vvip" ? (
                          // the film plays on the screen inside the lid, as it will in the real box
                          <video src="/assets/video/vvip-screen.mp4" muted autoPlay loop playsInline preload="metadata" aria-hidden="true" className="absolute rounded-[3px] object-cover" style={{ left: "32.96%", top: "20.55%", width: "34.4%", height: "14.45%" }} />
                        ) : null}
                      </div>
                    )}
                    <button
                      type="button"
                      onClick={() => setView3d((v) => ({ ...v, [b.id]: !v[b.id] }))}
                      className="absolute bottom-3 start-3 z-10 rounded-full border border-gold/40 bg-ground/75 px-3 py-1.5 text-xs text-goldhi backdrop-blur hover:bg-ground"
                    >
                      {show3d ? pick(lang, "عرض الصورة", "Show photo") : "⟲ " + pick(lang, "عرض 360°", "360° view")}
                    </button>
                  </div>
                  <p className="mt-4 font-display text-3xl text-cream md:text-4xl">{pick(lang, b.ar, b.en)}</p>
                  <p className="mt-1 text-muted">{pick(lang, b.sub_ar ?? "", b.sub_en ?? "")}</p>
                  {b.id === "vvip" ? (
                    <p className="mt-3 inline-flex items-center gap-2 self-start rounded-full border border-gold/40 bg-gold/10 px-3 py-1.5 text-sm text-goldhi">🎁 {pick(lang, "هدية: لبان عُماني حوجري داخل العلبة", "Gift inside: Omani Hojari frankincense")}</p>
                  ) : null}
                  {pieces.length ? (
                    <ul className="mt-4 grid grid-cols-2 gap-2">
                      {pieces.map((x) => (
                        <li key={x.variantId} className="flex items-center gap-2 rounded-xl border border-gold/15 bg-navy/60 p-1.5">
                          <img src={x.image} alt="" width={900} height={900} loading="lazy" className="h-10 w-10 shrink-0 rounded-lg bg-blush object-cover" />
                          <span className="text-sm leading-tight text-cream">{pick(lang, x.name_ar, x.name_en)}<span className="block text-[11px] text-muted">250 {pick(lang, "غ", "g")}</span></span>
                        </li>
                      ))}
                    </ul>
                  ) : null}
                  <div className="mt-auto flex flex-wrap items-center justify-between gap-4 pt-5">
                    <span className="font-display text-2xl text-goldhi">{custom ? `${pick(lang, "الصندوق", "Box")} ${fmt(b.price)} + ${pick(lang, "العسل", "honey")}` : fmt(b.price)}</span>
                    <button
                      type="button"
                      disabled={missing}
                      onClick={() => setOpenBox(b)}
                      className="rounded-xl bg-gold px-6 py-3 font-semibold text-ground hover:bg-goldhi disabled:opacity-40"
                    >
                      {missing ? pick(lang, "غير متوفر حاليا", "Not available right now") : custom ? pick(lang, "اختر عسلك", "Choose your honey") : pick(lang, "اطلب الصندوق", "Order this box")}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
          </section>
          ))}
          </>
        )}
        <p className="mt-10 text-center text-sm text-cream/75">
          {pick(lang, "تحتاج عددا كبيرا من الهدايا لشركتك أو مناسبتك؟ ", "Need many gifts for your company or event? ")}
          <a href="/corporate-gifts" className="text-goldhi underline">{pick(lang, "اطلب عرض سعر لهدايا الشركات", "Ask for a corporate gifts quote")}</a>
        </p>
      </div>
      {openBox ? <Picker box={openBox} products={products} fixed={openBox.pick4 ? null : boxContents(openBox, products, giftVip).pieces} onClose={() => setOpenBox(null)} /> : null}
    </>
  );
}

function Picker({ box, products, fixed, onClose }: { box: Tray; products: Products; fixed: GiftPiece[] | null; onClose: () => void }) {
  const lang = useLang();
  const fmt = useMoney();
  const navigate = useNavigate();
  const { addGift } = useCart();
  const { isSoon } = useComingSoon();
  const custom = fixed === null;
  const [picked, setPicked] = useState<GiftPiece[]>([]);
  const slots = fixed ?? picked;
  const honeys = products.filter((p) => p.category === "honey" && !isSoon(p.category));
  const jar = (p: Products[number]) => p.variants.find((v) => v.stock > 0 && is250(v.label_en));
  const has = (pid: number) => picked.some((x) => x.productId === pid);
  const toggle = (p: Products[number]) => {
    if (has(p.id)) return setPicked((s) => s.filter((x) => x.productId !== p.id));
    const v = jar(p);
    if (!v || picked.length >= box.slots) return;
    if (picked.length + 1 === box.slots) window.setTimeout(() => setStep(1), 350);
    setPicked((s) => [...s, { variantId: v.id, productId: p.id, name_ar: p.name_ar, name_en: p.name_en, label_ar: v.label_ar, label_en: v.label_en, price: v.price, image: p.image }]);
  };
  const total = box.price + (custom ? picked.reduce((n, x) => n + x.price, 0) : 0);
  const [message, setMessage] = useState("");
  const [screenMode, setScreenMode] = useState<"none" | "link" | "file">("none");
  const [link, setLink] = useState("");
  const [file, setFile] = useState<{ url: string; name: string } | null>(null);
  const [upBusy, setUpBusy] = useState(false);
  const [upErr, setUpErr] = useState("");
  const t = useT();
  const [step, setStep] = useState(0);
  const first = custom ? pick(lang, "العسل", "Honey") : pick(lang, "المحتويات", "Contents");
  const steps = isVBox(box) ? [first, t("step_card"), pick(lang, "الشاشة", "Screen")] : [first, t("step_card")];
  const last = steps.length - 1;
  const isV = vipKind(box.id) === "vvip";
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
              {custom
                ? pick(lang, `اختر ${box.slots} أنواع مختلفة · 250 غ · ${picked.length}/${box.slots}`, `Pick ${box.slots} different honeys · 250 g · ${picked.length}/${box.slots}`)
                : pick(lang, `${box.slots} أنواع مختارة · 250 غ لكل نوع · سعر مميز`, `${box.slots} chosen honeys · 250 g each · special price`)}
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
          {step === 0 && custom ? (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
              {honeys.map((p) => {
                const v = jar(p);
                const on = has(p.id);
                const off = !on && (!v || picked.length >= box.slots);
                return (
                  <button key={p.id} type="button" disabled={off} onClick={() => toggle(p)} className={`relative rounded-2xl border p-2 text-start transition ${on ? "border-gold bg-gold/15" : "border-gold/15 hover:border-gold/50"} disabled:opacity-35`}>
                    {on ? <span className="absolute end-3 top-3 z-10 grid h-7 w-7 place-items-center rounded-full bg-gold text-sm font-bold text-ground">✓</span> : null}
                    <img src={p.image} alt="" loading="lazy" width={900} height={900} className="aspect-square w-full rounded-xl bg-blush object-cover" />
                    <p className="mt-2 text-sm leading-snug text-cream">{pick(lang, p.name_ar, p.name_en)}</p>
                    <p className="text-xs text-muted">{v ? `250 ${pick(lang, "غ", "g")} · ${fmt(v.price)}` : pick(lang, "غير متوفر بحجم 250 غ", "No 250 g in stock")}</p>
                  </button>
                );
              })}
            </div>
          ) : null}
          {step === 0 && !custom ? (
            <>
              <p className="mb-3 font-display text-lg text-goldhi">{pick(lang, "ماذا في الصندوق", "What is in the box")}</p>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {slots.map((x) => (
                  <div key={x.variantId} className="rounded-2xl border border-gold/20 p-2">
                    <img src={x.image} alt="" loading="lazy" width={900} height={900} className="aspect-square w-full rounded-xl bg-blush object-cover" />
                    <p className="mt-2 text-sm leading-snug text-cream">{pick(lang, x.name_ar, x.name_en)}</p>
                    <p className="text-xs text-muted">250 {pick(lang, "غ", "g")}</p>
                  </div>
                ))}
              </div>
            </>
          ) : null}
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
          <span className="font-display text-xl text-goldhi">{fmt(total)}</span>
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
                  addGift({ tray: box.id, trayPrice: box.price, items: slots, message, screen: isV ? screen : "" });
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
