import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";

import { Field, inputCls } from "../components/store";
import { WELCOME_KEY } from "../components/welcome";
import { toOrderLines, useCart } from "../lib/cart";
import { useLang, useT } from "../lib/i18n";
import { getPublicSettings, me, placeOrder, quoteOrder } from "../lib/store.functions";
import { SLOTS, money, pick } from "../lib/site";

export const Route = createFileRoute("/checkout")({
  loader: async () => {
    const [settings, customer] = await Promise.all([getPublicSettings(), me()]);
    return { settings, customer };
  },
  head: () => ({ meta: [{ title: "إتمام الطلب | Checkout | Suhail" }, { name: "robots", content: "noindex" }] }),
  component: Checkout,
});

type QuoteResult = Awaited<ReturnType<typeof quoteOrder>>;

function Checkout() {
  const { settings, customer } = Route.useLoaderData();
  const t = useT();
  const lang = useLang();
  const navigate = useNavigate();
  const { lines, ready, clear } = useCart();

  const [name, setName] = useState(customer?.name ?? "");
  const [phone, setPhone] = useState(customer?.phone ?? "");
  const [email, setEmail] = useState(customer?.email ?? "");
  const [zone, setZone] = useState("");
  const [address, setAddress] = useState("");
  const [slot, setSlot] = useState(SLOTS[0].id);
  const [notes, setNotes] = useState("");
  const [giftWrap, setGiftWrap] = useState(false);
  const [giftMessage, setGiftMessage] = useState("");
  const [codeInput, setCodeInput] = useState("");
  const [code, setCode] = useState("");
  const [quote, setQuote] = useState<QuoteResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [touched, setTouched] = useState(false);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(WELCOME_KEY);
      if (saved) {
        setCodeInput(saved);
        setCode(saved);
      }
    } catch {
      /* ignore */
    }
  }, []);

  const orderLines = useMemo(() => toOrderLines(lines), [lines]);

  useEffect(() => {
    if (!ready || !orderLines.length) return;
    let live = true;
    const h = setTimeout(async () => {
      try {
        const q = await quoteOrder({ data: { lines: orderLines, zone, giftWrap, code } });
        if (live) setQuote(q);
      } catch {
        if (live) setQuote(null);
      }
    }, 250);
    return () => {
      live = false;
      clearTimeout(h);
    };
  }, [ready, orderLines, zone, giftWrap, code]);

  if (ready && !lines.length) {
    return (
      <div className="mx-auto max-w-xl px-4 py-28 text-center">
        <h1 className="font-display text-4xl text-cream">{t("cart_empty")}</h1>
        <Link to="/shop" className="mt-6 inline-block border-b border-gold pb-0.5 text-goldhi">{t("continue_shopping")}</Link>
      </div>
    );
  }

  const discountMsg = (() => {
    if (!quote || !code) return "";
    if (quote.discountCode) return "";
    const e = quote.discountError;
    if (e.startsWith("min:")) return pick(lang, `الحد الأدنى للطلب ${e.slice(4)} ر.ق`, `Minimum order QAR ${e.slice(4)}`);
    if (e === "expired") return pick(lang, "انتهت صلاحية الكود", "This code has expired");
    if (e === "used_up") return pick(lang, "تم استخدام هذا الكود", "This code has been used");
    return pick(lang, "الكود غير صحيح", "Invalid code");
  })();

  const errs = {
    name: touched && name.trim().length < 2 ? t("required") : "",
    phone: touched && phone.replace(/\D/g, "").length < 8 ? t("required") : "",
    zone: touched && !zone ? t("required") : "",
    address: touched && address.trim().length < 4 ? t("required") : "",
  };

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setTouched(true);
    setError("");
    if (name.trim().length < 2 || phone.replace(/\D/g, "").length < 8 || !zone || address.trim().length < 4) return;
    setBusy(true);
    try {
      const r = await placeOrder({
        data: {
          lines: orderLines,
          zone,
          giftWrap,
          code: quote?.discountCode ? code : "",
          name,
          phone,
          email,
          address,
          slot,
          notes,
          giftMessage: giftWrap ? giftMessage : "",
        },
      });
      if (!r.ok) {
        setError(r.errors.some((x) => x.startsWith("stock") || x.startsWith("unavailable")) ? t("stock_error") : t("error_generic"));
        setBusy(false);
        return;
      }
      const z = settings.zones.find((x) => x.id === zone);
      const text = [
        pick(lang, `طلب جديد من موقع سهيل: ${r.number}`, `New Suhail order: ${r.number}`),
        ...lines.map((l) =>
          l.kind === "item"
            ? `- ${pick(lang, l.name_ar, l.name_en)} (${pick(lang, l.label_ar, l.label_en)}) x${l.qty}`
            : `- ${t("gift_line")}: ${l.items.map((i) => pick(lang, i.name_ar, i.name_en)).join(", ")} x${l.qty}`,
        ),
        `${t("total")}: ${money(r.total, lang)}`,
        `${name} | ${phone}`,
        `${z ? pick(lang, z.ar, z.en) : ""}, ${address}`,
      ].join("\n");
      try {
        window.sessionStorage.setItem("suhail_last_order", JSON.stringify({ number: r.number, text, whatsapp: r.whatsapp, total: r.total }));
        if (quote?.discountCode) window.localStorage.removeItem(WELCOME_KEY);
      } catch {
        /* ignore */
      }
      clear();
      void navigate({ to: "/order/$number", params: { number: r.number } });
    } catch {
      setError(t("error_generic"));
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-4 pt-14 md:px-8">
      <h1 className="font-display text-4xl text-cream md:text-5xl">{t("checkout_title")}</h1>
      <form onSubmit={submit} noValidate className="mt-10 grid gap-10 md:grid-cols-[1.4fr_1fr]">
        <div className="space-y-10">
          <section className="space-y-5">
            <h2 className="text-lg font-semibold text-gold">{t("your_details")}</h2>
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label={t("name")} htmlFor="c-name" error={errs.name}>
                <input id="c-name" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} className={inputCls} />
              </Field>
              <Field label={t("phone")} htmlFor="c-phone" error={errs.phone}>
                <input id="c-phone" type="tel" dir="ltr" autoComplete="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+974" className={inputCls} />
              </Field>
            </div>
            <Field label={t("email_opt")} htmlFor="c-email">
              <input id="c-email" type="email" dir="ltr" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className={inputCls} />
            </Field>
          </section>

          <section className="space-y-5">
            <h2 className="text-lg font-semibold text-gold">{t("delivery")}</h2>
            <Field label={t("area")} htmlFor="c-zone" error={errs.zone}>
              <select id="c-zone" value={zone} onChange={(e) => setZone(e.target.value)} className={inputCls}>
                <option value="">{t("choose_area")}</option>
                {settings.zones.map((z) => (
                  <option key={z.id} value={z.id}>
                    {pick(lang, z.ar, z.en)} ({money(z.fee, lang)})
                  </option>
                ))}
              </select>
            </Field>
            <Field label={t("address")} htmlFor="c-address" error={errs.address}>
              <textarea id="c-address" rows={3} value={address} onChange={(e) => setAddress(e.target.value)} placeholder={t("address_ph")} className={inputCls} />
            </Field>
            <fieldset>
              <legend className="mb-2 text-sm text-cream/90">{t("slot")}</legend>
              <div className="flex flex-wrap gap-2">
                {SLOTS.map((s) => (
                  <label key={s.id} className={`cursor-pointer rounded-xl border px-4 py-2.5 text-sm ${slot === s.id ? "border-gold bg-gold/10 text-goldhi" : "border-gold/25 text-cream"}`}>
                    <input type="radio" name="slot" value={s.id} checked={slot === s.id} onChange={() => setSlot(s.id)} className="sr-only" />
                    {pick(lang, s.ar, s.en)}
                  </label>
                ))}
              </div>
            </fieldset>
            <Field label={t("notes")} htmlFor="c-notes">
              <input id="c-notes" value={notes} onChange={(e) => setNotes(e.target.value)} className={inputCls} />
            </Field>
            <label className="flex items-center gap-3 text-cream">
              <input type="checkbox" checked={giftWrap} onChange={(e) => setGiftWrap(e.target.checked)} className="h-5 w-5 accent-[#C49A6C]" />
              {t("gift_wrap")} (+{money(settings.giftWrapFee, lang)})
            </label>
            {giftWrap ? (
              <Field label={t("gift_msg")} htmlFor="c-giftmsg">
                <textarea id="c-giftmsg" rows={2} maxLength={300} value={giftMessage} onChange={(e) => setGiftMessage(e.target.value)} className={inputCls} />
              </Field>
            ) : null}
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold text-gold">{t("payment")}</h2>
            <div className="flex items-center gap-3 rounded-xl border border-gold bg-gold/10 px-4 py-3.5 text-cream">
              <img src="/assets/icons/cash.png" alt="" width={160} height={160} className="h-7 w-7" />
              {t("cod")}
            </div>
            {!settings.cardPayments ? <p className="text-sm text-muted">{t("card_soon")}</p> : null}
          </section>
        </div>

        <aside className="h-fit space-y-4 rounded-2xl border border-gold/15 bg-navy p-6 md:sticky md:top-28">
          <ul className="space-y-2 text-sm">
            {lines.map((l) => (
              <li key={l.key} className="flex justify-between gap-3">
                <span className="text-cream/85">
                  {l.kind === "item" ? (
                    <>
                      {pick(lang, l.name_ar, l.name_en)} <bdi className="text-muted">{pick(lang, l.label_ar, l.label_en)}</bdi>
                    </>
                  ) : (
                    t("gift_line")
                  )}{" "}
                  <bdi>×{l.qty}</bdi>
                </span>
              </li>
            ))}
          </ul>
          <div className="flex gap-2 border-t border-gold/15 pt-4">
            <label htmlFor="c-code" className="sr-only">{t("discount_code")}</label>
            <input id="c-code" dir="ltr" value={codeInput} onChange={(e) => setCodeInput(e.target.value.toUpperCase())} placeholder={t("discount_code")} className={`${inputCls} py-2.5`} />
            <button type="button" onClick={() => setCode(codeInput.trim())} className="rounded-xl border border-gold/50 px-4 text-sm text-goldhi hover:bg-gold/10">
              {t("apply")}
            </button>
          </div>
          {discountMsg ? <p className="text-sm text-red-300">{discountMsg}</p> : null}
          {quote ? (
            <dl className="space-y-2 border-t border-gold/15 pt-4 text-sm">
              <Row k={t("subtotal")} v={money(quote.subtotal, lang)} />
              {quote.traysFee ? <Row k={t("trays_fee")} v={pick(lang, "ضمن المجموع", "included")} /> : null}
              {quote.discount ? <Row k={`${t("discount")} (${quote.discountCode})`} v={`- ${money(quote.discount, lang)}`} /> : null}
              {quote.giftWrapFee ? <Row k={t("wrap_fee")} v={money(quote.giftWrapFee, lang)} /> : null}
              <Row k={t("delivery_fee")} v={zone ? (quote.deliveryFee ? money(quote.deliveryFee, lang) : t("free")) : "..."} />
              <div className="flex justify-between border-t border-gold/15 pt-3 text-lg">
                <dt>{t("total")}</dt>
                <dd className="text-goldhi tabular-nums">{money(quote.total, lang)}</dd>
              </div>
              {settings.freeDeliveryOver > 0 ? (
                <p className="text-xs text-muted">
                  {t("free_over")} {money(settings.freeDeliveryOver, lang)}
                </p>
              ) : null}
              {!quote.ok ? <p className="text-sm text-red-300">{t("stock_error")}</p> : null}
            </dl>
          ) : (
            <div className="h-32 animate-pulse rounded-xl bg-surface" />
          )}
          {error ? <p className="text-sm text-red-300" role="alert">{error}</p> : null}
          <button type="submit" disabled={busy || !quote?.ok} className="w-full rounded-xl bg-gold py-4 text-lg font-semibold text-ground transition hover:bg-goldhi active:translate-y-[1px] disabled:opacity-50">
            {busy ? t("placing") : t("place_order")}
          </button>
        </aside>
      </form>
    </div>
  );
}

function Row({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex justify-between">
      <dt className="text-cream/80">{k}</dt>
      <dd className="tabular-nums text-cream">{v}</dd>
    </div>
  );
}
