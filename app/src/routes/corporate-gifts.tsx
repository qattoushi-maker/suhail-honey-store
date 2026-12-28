import { Link, createFileRoute } from "@tanstack/react-router";
import { useState } from "react";

import { Field, PageTitle, PhoneInput, inputCls } from "../components/store";
import { useLang } from "../lib/i18n";
import { pick } from "../lib/site";
import { sendCorporateRequest } from "../lib/store.functions";

export const Route = createFileRoute("/corporate-gifts")({
  head: ({ match }) => {
    const en = (match as { context?: { lang?: string } }).context?.lang === "en";
    const title = en ? "Corporate honey gifts in Qatar | Suhail Honey" : "هدايا الشركات من العسل في قطر | سهيل للعسل";
    const desc = en
      ? "Luxury honey gifts for companies and events in Qatar: VIP boxes, large quantities, your company's card and branding, delivered on time."
      : "هدايا عسل فاخرة للشركات والمناسبات في قطر: صناديق VIP، كميات كبيرة، بطاقة وهوية شركتك، وتسليم في الموعد.";
    return { meta: [{ title }, { name: "description", content: desc }, { property: "og:title", content: title }, { property: "og:description", content: desc }, { property: "og:image", content: "https://suhailhoneys.com/assets/gift/vip-tile.jpg" }] };
  },
  component: Corporate,
});

const POINTS: { ar: string; en: string; d_ar: string; d_en: string }[] = [
  { ar: "صناديق فاخرة", en: "Luxury boxes", d_ar: "صناديق VIP وVVIP الخشبية، أو علب هدايا تختار محتواها.", d_en: "Wooden VIP and VVIP boxes, or gift boxes you fill yourself." },
  { ar: "هوية شركتك", en: "Your branding", d_ar: "بطاقة إهداء باسم شركتك ورسالتك، مع إمكانية إضافة الشعار.", d_en: "A gift card with your company name and message, with your logo where possible." },
  { ar: "كميات كبيرة", en: "Large quantities", d_ar: "من عشر هدايا إلى مئات، بتجهيز موحد وجودة واحدة.", d_en: "From ten gifts to hundreds, prepared to one standard." },
  { ar: "تسليم في الموعد", en: "On-time delivery", d_ar: "توصيل لمقر الشركة أو لعناوين متعددة داخل قطر.", d_en: "Delivered to your office or to several addresses in Qatar." },
];

function Corporate() {
  const lang = useLang();
  const [company, setCompany] = useState("");
  const [name, setName] = useState("");
  const [code, setCode] = useState("+974");
  const [local, setLocal] = useState("");
  const [email, setEmail] = useState("");
  const [qty, setQty] = useState("");
  const [budget, setBudget] = useState("");
  const [date, setDate] = useState("");
  const [logo, setLogo] = useState<{ url: string; name: string } | null>(null);
  const [upBusy, setUpBusy] = useState(false);
  const [body, setBody] = useState("");
  const [trap, setTrap] = useState("");
  const [state, setState] = useState<"idle" | "busy" | "done">("idle");
  const [err, setErr] = useState("");

  const upload = async (f: File) => {
    setErr("");
    if (f.size > 10 * 1024 * 1024) return setErr(pick(lang, "حجم الشعار أكبر من 10 ميغابايت", "The logo is over 10 MB"));
    setUpBusy(true);
    try {
      const res = await fetch("/api/gift-media", { method: "POST", headers: { "Content-Type": f.type || "application/octet-stream", "X-File-Name": encodeURIComponent(f.name) }, body: f });
      const j = (await res.json().catch(() => ({}))) as { url?: string };
      if (!res.ok || !j.url) throw new Error("upload");
      setLogo({ url: j.url, name: f.name });
    } catch {
      setErr(pick(lang, "تعذر رفع الشعار. استخدم صورة PNG أو JPG، أو أرسله لاحقا بالبريد.", "Could not upload the logo. Use a PNG or JPG, or email it later."));
    } finally {
      setUpBusy(false);
    }
  };

  if (state === "done") {
    return (
      <div className="mx-auto max-w-2xl px-4 py-24 text-center">
        <p className="text-5xl">✓</p>
        <h1 className="mt-4 font-display text-4xl text-cream">{pick(lang, "وصلنا طلبك", "We have your request")}</h1>
        <p className="mt-4 leading-relaxed text-cream/80">{pick(lang, "شكرا لك. سنجهز لك عرض سعر ونتواصل معك قريبا.", "Thank you. We will prepare a quote and contact you soon.")}</p>
      </div>
    );
  }

  return (
    <>
      <PageTitle
        title={pick(lang, "هدايا الشركات", "Corporate gifts")}
        sub={pick(lang, "هدايا عسل فاخرة تليق بعملائكم وفريقكم في المناسبات والأعياد واليوم الوطني.", "Luxury honey gifts for your clients and team, for occasions, Eid and National Day.")}
      />
      <div className="mx-auto mt-10 grid max-w-7xl gap-10 px-4 pb-20 md:grid-cols-[1fr_1.1fr] md:px-8">
        <div className="space-y-6">
          <img src="/assets/gift/vip-tile.jpg?v=3" alt={pick(lang, "صناديق هدايا سهيل الفاخرة", "Suhail luxury gift boxes")} width={900} height={990} className="w-full rounded-3xl object-cover" />
          <ul className="grid gap-4 sm:grid-cols-2">
            {POINTS.map((p) => (
              <li key={p.ar} className="rounded-2xl border border-gold/20 bg-navy p-4">
                <p className="font-display text-lg text-goldhi">{pick(lang, p.ar, p.en)}</p>
                <p className="mt-1 text-sm text-cream/75">{pick(lang, p.d_ar, p.d_en)}</p>
              </li>
            ))}
          </ul>
          <p className="text-sm text-cream/70">
            {pick(lang, "لهدايا قليلة العدد يمكنك الطلب مباشرة من ", "For a few gifts you can order directly from ")}
            <Link to="/vip-gifts" className="text-goldhi underline">{pick(lang, "هدايا VIP", "VIP gifts")}</Link>
            {pick(lang, " أو ", " or ")}
            <Link to="/gift" className="text-goldhi underline">{pick(lang, "اصنع هديتك", "Build a gift")}</Link>.
          </p>
        </div>
        <form
          className="space-y-5"
          onSubmit={async (e) => {
            e.preventDefault();
            setErr("");
            const n = Number(qty);
            if (local.replace(/\D/g, "").length < 7) return setErr(pick(lang, "اكتب رقم جوال صحيح", "Enter a valid mobile number"));
            if (!Number.isInteger(n) || n < 1) return setErr(pick(lang, "اكتب عدد الهدايا", "Enter the number of gifts"));
            setState("busy");
            try {
              await sendCorporateRequest({ data: { company, name, phone: `${code} ${local.trim()}`, email, qty: n, budget, date, logo: logo?.url ?? "", body, website: trap } });
              setState("done");
            } catch {
              setState("idle");
              setErr(pick(lang, "تعذر الإرسال. تأكد من البيانات وحاول مرة أخرى.", "Could not send. Check your details and try again."));
            }
          }}
        >
          <h2 className="font-display text-2xl text-cream">{pick(lang, "اطلب عرض سعر", "Request a quote")}</h2>
          <Field label={pick(lang, "اسم الشركة أو الجهة", "Company or organisation")} htmlFor="cg-company">
            <input id="cg-company" required minLength={2} maxLength={120} autoComplete="organization" value={company} onChange={(e) => setCompany(e.target.value)} className={inputCls} />
          </Field>
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label={pick(lang, "اسمك", "Your name")} htmlFor="cg-name">
              <input id="cg-name" required minLength={2} maxLength={80} autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} className={inputCls} />
            </Field>
            <Field label={pick(lang, "البريد الإلكتروني", "Email")} htmlFor="cg-email">
              <input id="cg-email" type="email" required dir="ltr" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className={inputCls} />
            </Field>
          </div>
          <Field label={pick(lang, "رقم الجوال", "Mobile number")} htmlFor="cg-phone">
            <PhoneInput id="cg-phone" code={code} local={local} onCode={setCode} onLocal={setLocal} lang={lang} />
          </Field>
          <div className="grid gap-5 sm:grid-cols-3">
            <Field label={pick(lang, "عدد الهدايا", "Number of gifts")} htmlFor="cg-qty">
              <input id="cg-qty" type="number" inputMode="numeric" min={1} required value={qty} onChange={(e) => setQty(e.target.value)} className={inputCls} />
            </Field>
            <Field label={pick(lang, "الميزانية للهدية (اختياري)", "Budget per gift (optional)")} htmlFor="cg-budget">
              <input id="cg-budget" maxLength={40} value={budget} onChange={(e) => setBudget(e.target.value)} placeholder={pick(lang, "مثال: 300 ر.ق", "e.g. QAR 300")} className={inputCls} />
            </Field>
            <Field label={pick(lang, "مطلوب قبل (اختياري)", "Needed by (optional)")} htmlFor="cg-date">
              <input id="cg-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} className={inputCls} />
            </Field>
          </div>
          <Field label={pick(lang, "شعار الشركة (اختياري)", "Company logo (optional)")} htmlFor="cg-logo">
            <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-gold/40 px-4 py-4 text-sm text-cream hover:bg-gold/5">
              <input id="cg-logo" type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) void upload(f); e.target.value = ""; }} />
              {upBusy ? pick(lang, "جار الرفع…", "Uploading…") : logo ? `✓ ${logo.name}` : pick(lang, "اختر صورة الشعار (PNG أو JPG)", "Choose the logo image (PNG or JPG)")}
            </label>
          </Field>
          <Field label={pick(lang, "تفاصيل إضافية (اختياري)", "More details (optional)")} htmlFor="cg-body">
            <textarea id="cg-body" rows={5} maxLength={3000} value={body} onChange={(e) => setBody(e.target.value)} placeholder={pick(lang, "مثال: هدايا لعملائنا في اليوم الوطني، صندوق VIP لكل عميل مع بطاقة باسم الشركة، التوصيل لعنوان واحد في الدوحة.", "Example: National Day gifts for our clients, a VIP box each with a card in our name, delivered to one address in Doha.")} className={inputCls} />
          </Field>
          <input type="text" tabIndex={-1} autoComplete="off" aria-hidden="true" value={trap} onChange={(e) => setTrap(e.target.value)} className="hidden" name="website" />
          {err ? <p className="text-sm text-red-300" role="alert">{err}</p> : null}
          <button type="submit" disabled={state === "busy" || upBusy} className="w-full rounded-xl bg-gold py-3.5 font-semibold text-ground transition hover:bg-goldhi disabled:opacity-60 sm:w-auto sm:px-10">
            {state === "busy" ? pick(lang, "جار الإرسال...", "Sending...") : pick(lang, "إرسال الطلب", "Send request")}
          </button>
        </form>
      </div>
    </>
  );
}
