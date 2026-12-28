import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";

import { Field, PhoneInput, inputCls, splitPhone } from "../components/store";
import { WELCOME_KEY } from "../components/welcome";
import { toOrderLines, useCart } from "../lib/cart";
import { useCurrency, useLang, useT } from "../lib/i18n";
import { getPaymentInfo, getPublicSettings, me, placeOrder, quoteOrder, saveCartDraft } from "../lib/store.functions";
import { COUNTRY_CURRENCY, QATAR, SLOTS, money, moneyAs, pick } from "../lib/site";
import { allTrays } from "../lib/site";
import { track } from "../lib/track";

export const Route = createFileRoute("/checkout")({
  loader: async () => {
    const [settings, customer, pay] = await Promise.all([getPublicSettings(), me(), getPaymentInfo().catch(() => ({ cardReady: false, cardTest: false }))]);
    return { settings, customer, pay };
  },
  head: () => ({ meta: [{ title: "إتمام الطلب | Checkout | Suhail" }, { name: "robots", content: "noindex" }] }),
  component: Checkout,
});

type QuoteResult = Awaited<ReturnType<typeof quoteOrder>>;

function Checkout() {
  const { settings, customer, pay } = Route.useLoaderData();
  const t = useT();
  const lang = useLang();
  const navigate = useNavigate();
  const { lines, ready, clear } = useCart();

  const [name, setName] = useState(customer?.name ?? "");
  const initPhone = splitPhone(customer?.phone ?? "");
  const geoDial = ({ QAR: "+974", SAR: "+966", AED: "+971", KWD: "+965", BHD: "+973", OMR: "+968" } as const)[useCurrency()] ?? "+974";
  const [dialCode, setDialCode] = useState(customer?.phone ? initPhone.code : geoDial);
  const [phoneLocal, setPhoneLocal] = useState(initPhone.local);
  const [codeTouched, setCodeTouched] = useState(!!customer?.phone);
  const phone = `${dialCode} ${phoneLocal.replace(/\s/g, "")}`;
  const localDigits = phoneLocal.replace(/\D/g, "").replace(/^0+/, "");
  const [email, setEmail] = useState(customer?.email ?? "");
  const [zone, setZone] = useState("");
  const visitorCur = useCurrency();
  const geoCountry = ({ QAR: "QA", SAR: "SA", AED: "AE", KWD: "KW", BHD: "BH", OMR: "OM" } as const)[visitorCur] ?? "QA";
  const geoOk = geoCountry === "QA" || !!settings.gcc?.enabled && settings.gcc.countries.some((c) => c.id === geoCountry && c.enabled);
  const [country, setCountry] = useState<"QA" | "SA" | "AE" | "KW" | "BH" | "OM">(geoOk ? geoCountry : "QA");
  const [city, setCity] = useState("");
  const [payment, setPayment] = useState<"cod" | "card">("cod");
  const [address, setAddress] = useState("");
  const [slot, setSlot] = useState(SLOTS[0].id);
  const [notes, setNotes] = useState("");
  const [giftWrap, setGiftWrap] = useState(false);
  const [giftMessage, setGiftMessage] = useState("");
  const [codeInput, setCodeInput] = useState("");
  const [code, setCode] = useState("");
  const [usePoints, setUsePoints] = useState(false);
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
  const [begun, setBegun] = useState(false);
  useEffect(() => {
    if (begun || !ready || !lines.length) return;
    setBegun(true);
    track("begin_checkout", { value: lines.reduce((s, l) => s + (l.kind === "item" ? l.price * l.qty : 0), 0) });
  }, [begun, ready, lines]);

  // remember a started checkout, so the shop can remind the customer if it isn't finished
  useEffect(() => {
    const digits = phoneLocal.replace(/\D/g, "");
    if (!ready || !lines.length || (digits.length < 7 && !/^\S+@\S+\.\S+$/.test(email))) return;
    const h = setTimeout(() => {
      let token = "";
      try {
        token = window.localStorage.getItem("suhail_draft") || "";
        if (!token) {
          token = Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => b.toString(36).padStart(2, "0")).join("").slice(0, 24);
          window.localStorage.setItem("suhail_draft", token);
        }
      } catch {
        return;
      }
      const items = lines.slice(0, 30).map((l) => ({
        n: (l.kind === "item" ? `${l.name_ar} (${l.label_ar})` : `${t("gift_line")}: ${l.items.map((i) => i.name_ar).join("، ")}`).slice(0, 120),
        q: Math.min(99, Math.max(1, l.qty)),
      }));
      void saveCartDraft({ data: { token, name: name.slice(0, 80), phone: `${dialCode} ${digits}`.slice(0, 24), email: email.slice(0, 120), items, total: quote?.total ?? 0, lang } }).catch(() => null);
    }, 1500);
    return () => clearTimeout(h);
  }, [ready, lines, name, phoneLocal, dialCode, email, quote?.total, lang]);

  useEffect(() => {
    if (!ready || !orderLines.length) return;
    let live = true;
    const h = setTimeout(async () => {
      try {
        const q = await quoteOrder({ data: { lines: orderLines, zone, country, giftWrap, code, usePoints } });
        if (live) setQuote(q);
      } catch {
        if (live) setQuote(null);
      }
    }, 250);
    return () => {
      live = false;
      clearTimeout(h);
    };
  }, [ready, orderLines, zone, country, giftWrap, code, usePoints]);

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
    if (e === "not_started") return pick(lang, "هذا العرض لم يبدأ بعد", "This offer has not started yet");
    if (e === "used_up") return pick(lang, "تم استخدام هذا الكود", "This code has been used");
    return pick(lang, "الكود غير صحيح", "Invalid code");
  })();

  const isQA = country === "QA";
  const cur = COUNTRY_CURRENCY[country] ?? "QAR";
  const m = (qar: number) => moneyAs(qar, cur, lang);
  const gccList = settings.gcc?.enabled ? settings.gcc.countries.filter((c) => c.enabled) : [];
  const gcc = gccList.find((c) => c.id === country);
  const cardOk = pay.cardReady && (isQA ? settings.cardPayments : true);
  const method: "cod" | "card" | "link" = isQA ? (payment === "card" && cardOk ? "card" : "cod") : cardOk ? "card" : "link";
  const errs = {
    name: touched && name.trim().length < 2 ? t("required") : "",
    phone: touched && localDigits.length < 7 ? t("required") : "",
    zone: touched && isQA && !zone ? t("required") : "",
    city: touched && !isQA && city.trim().length < 2 ? t("required") : "",
    address: touched && address.trim().length < 4 ? t("required") : "",
  };

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setTouched(true);
    setError("");
    if (name.trim().length < 2 || localDigits.length < 7 || (isQA ? !zone : city.trim().length < 2) || address.trim().length < 4) return;
    setBusy(true);
    try {
      const r = await placeOrder({
        data: {
          lines: orderLines,
          zone: isQA ? zone : "",
          country,
          city: isQA ? "" : city,
          payment: method,
          lang,
          giftWrap,
          code: quote?.discountCode ? code : "",
          usePoints: usePoints && (quote?.pointsUsed ?? 0) > 0,
          name,
          phone: `${dialCode} ${localDigits}`,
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
      const z = isQA ? settings.zones.find((x) => x.id === zone) : gcc;
      const text = [
        pick(lang, `طلب جديد من موقع سهيل: ${r.number}`, `New Suhail order: ${r.number}`),
        ...lines.map((l) =>
          l.kind === "item"
            ? `- ${pick(lang, l.name_ar, l.name_en)} (${pick(lang, l.label_ar, l.label_en)}) x${l.qty}`
            : `- ${t("gift_line")}: ${l.items.map((i) => pick(lang, i.name_ar, i.name_en)).join(", ")} x${l.qty}`,
        ),
        `${t("total")}: ${m(r.total)}`,
        `${name} | ${phone}`,
        `${z ? pick(lang, z.ar, z.en) : ""}${!isQA && city ? `, ${city}` : ""}, ${address}`,
      ].join("\n");
      try {
        window.localStorage.removeItem("suhail_draft");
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
                <PhoneInput id="c-phone" code={dialCode} local={phoneLocal} onCode={(c) => { setDialCode(c); setCodeTouched(true); }} onLocal={setPhoneLocal} lang={lang} />
              </Field>
            </div>
            <Field label={t("email_opt")} htmlFor="c-email">
              <input id="c-email" type="email" dir="ltr" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className={inputCls} />
            </Field>
          </section>

          <section className="space-y-5">
            <h2 className="text-lg font-semibold text-gold">{t("delivery")}</h2>
            {gccList.length ? (
              <Field label={pick(lang, "الدولة", "Country")} htmlFor="c-country">
                <select id="c-country" value={country} onChange={(e) => {
                  const v = e.target.value as typeof country;
                  setCountry(v);
                  const d = v === "QA" ? QATAR.dial : gccList.find((c) => c.id === v)?.dial;
                  if (d && !codeTouched) setDialCode(d);
                }} className={inputCls}>
                  <option value="QA">{pick(lang, QATAR.ar, QATAR.en)}</option>
                  {gccList.map((c) => (
                    <option key={c.id} value={c.id}>{pick(lang, c.ar, c.en)}</option>
                  ))}
                </select>
              </Field>
            ) : null}
            {isQA ? (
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
            ) : (
              <>
                <Field label={pick(lang, "المدينة", "City")} htmlFor="c-city" error={errs.city}>
                  <input id="c-city" autoComplete="address-level2" value={city} onChange={(e) => setCity(e.target.value)} className={inputCls} />
                </Field>
                <p className="text-sm text-muted">
                  {pick(lang, `شحن سريع عبر أرامكس، يصل خلال ${gcc?.days ?? "2-4"} أيام عمل. الرسوم حسب وزن الطلب.`, `Express shipping with Aramex, arrives in ${gcc?.days ?? "2-4"} working days. Fee depends on order weight.`)}
                </p>
              </>
            )}
            <Field label={t("address")} htmlFor="c-address" error={errs.address}>
              <textarea id="c-address" rows={3} value={address} onChange={(e) => setAddress(e.target.value)} placeholder={isQA ? t("address_ph") : pick(lang, "الحي، الشارع، رقم المبنى أو الشقة، والرمز البريدي إن وجد", "District, street, building or flat, and postcode if any")} className={inputCls} />
            </Field>
            {isQA ? (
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
            ) : null}
            <Field label={t("notes")} htmlFor="c-notes">
              <input id="c-notes" value={notes} onChange={(e) => setNotes(e.target.value)} className={inputCls} />
            </Field>
            <label className="flex items-center gap-3 text-cream">
              <input type="checkbox" checked={giftWrap} onChange={(e) => setGiftWrap(e.target.checked)} className="h-5 w-5 accent-[#C49A6C]" />
              {t("gift_wrap")} (+{m(settings.giftWrapFee)})
            </label>
            {giftWrap ? (
              <Field label={t("gift_msg")} htmlFor="c-giftmsg">
                <textarea id="c-giftmsg" rows={2} maxLength={300} value={giftMessage} onChange={(e) => setGiftMessage(e.target.value)} className={inputCls} />
              </Field>
            ) : null}
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold text-gold">{t("payment")}</h2>
            {isQA ? (
              <label className={`flex cursor-pointer items-center gap-3 rounded-xl border px-4 py-3.5 text-cream ${method === "cod" ? "border-gold bg-gold/10" : "border-gold/25"}`}>
                <input type="radio" name="pay" checked={method === "cod"} onChange={() => setPayment("cod")} className="sr-only" />
                <img src="/assets/icons/cash.png" alt="" width={160} height={160} className="h-7 w-7" />
                {t("cod")}
              </label>
            ) : null}
            {cardOk ? (
              <label className={`flex cursor-pointer items-center gap-3 rounded-xl border px-4 py-3.5 text-cream ${method === "card" ? "border-gold bg-gold/10" : "border-gold/25"}`}>
                <input type="radio" name="pay" checked={method === "card"} onChange={() => setPayment("card")} className="sr-only" />
                <span aria-hidden className="grid h-7 w-7 place-items-center rounded-md bg-cream/10 text-sm">💳</span>
                <span>
                  {pick(lang, "بطاقة أو Apple Pay", "Card or Apple Pay")}
                  <span className="block text-xs text-muted">Visa · Mastercard · mada · KNET · Benefit</span>
                </span>
                {pay.cardTest ? <span className="ms-auto rounded-full bg-amber-400/20 px-2 py-0.5 text-xs text-amber-200">TEST</span> : null}
              </label>
            ) : null}
            {!isQA && !cardOk ? (
              <div className="rounded-xl border border-gold bg-gold/10 px-4 py-3.5 text-cream">
                {pick(lang, "الدفع المسبق: نرسل لك رابط دفع على واتساب بعد الطلب، ونشحن بعد الدفع.", "Pay in advance: we send you a payment link on WhatsApp after you order, and ship once paid.")}
              </div>
            ) : null}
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
                    <>
                      {t("gift_line")}: {pick(lang, allTrays({ vip: 1, vvip: 1, vip_custom: 1, vvip_custom: 1 }).find((x) => x.id === l.tray)?.ar ?? "", allTrays({ vip: 1, vvip: 1, vip_custom: 1, vvip_custom: 1 }).find((x) => x.id === l.tray)?.en ?? "")}{" "}
                      <bdi className="text-muted">({m(l.trayPrice)})</bdi>
                      <span className="block text-xs text-muted">{l.items.map((i) => `${pick(lang, i.name_ar, i.name_en)} ${m(i.price)}`).join(" · ")}</span>
                    </>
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
          {quote && quote.pointsValuePer100 > 0 ? (
            customer ? (
              quote.pointsBalance >= 100 ? (
                <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-gold/30 bg-gold/5 p-3 text-sm">
                  <input type="checkbox" checked={usePoints} onChange={(e) => setUsePoints(e.target.checked)} className="h-4 w-4 accent-[#c49a6c]" />
                  <span>
                    {pick(lang, `استخدم نقاط سهيل (رصيدك ${quote.pointsBalance} نقطة)`, `Use Suhail points (you have ${quote.pointsBalance})`)}
                    <span className="block text-xs text-muted">{pick(lang, `كل 100 نقطة = ${quote.pointsValuePer100} ر.ق`, `Every 100 points = QAR ${quote.pointsValuePer100}`)}</span>
                  </span>
                </label>
              ) : (
                <p className="text-xs text-muted">{pick(lang, `رصيد نقاط سهيل: ${quote.pointsBalance}. تكسب نقاطا على كل طلب يصل إليك، وكل 100 نقطة = ${quote.pointsValuePer100} ر.ق.`, `Suhail points: ${quote.pointsBalance}. You earn points on every delivered order; every 100 points = QAR ${quote.pointsValuePer100}.`)}</p>
              )
            ) : (
              <p className="text-xs text-muted">
                <Link to="/account" className="text-goldhi underline">{pick(lang, "سجّل دخولك", "Sign in")}</Link>{" "}
                {pick(lang, `لتجمع نقاط سهيل على طلبك: كل 100 نقطة = ${quote.pointsValuePer100} ر.ق خصم.`, `to earn Suhail points on this order: every 100 points = QAR ${quote.pointsValuePer100} off.`)}
              </p>
            )
          ) : null}
          {quote ? (
            <dl className="space-y-2 border-t border-gold/15 pt-4 text-sm">
              <Row k={t("subtotal")} v={m(quote.subtotal)} />
              {quote.traysFee ? <Row k={`${t("trays_fee")} ${pick(lang, "(ضمن المجموع)", "(included)")}`} v={m(quote.traysFee)} /> : null}
              {quote.discount ? <Row k={`${t("discount")} (${quote.discountCode})`} v={`- ${m(quote.discount)}`} /> : null}
              {quote.pointsDiscount ? <Row k={pick(lang, `نقاط سهيل (${quote.pointsUsed})`, `Suhail points (${quote.pointsUsed})`)} v={`- ${m(quote.pointsDiscount)}`} /> : null}
              {quote.giftWrapFee ? <Row k={t("wrap_fee")} v={m(quote.giftWrapFee)} /> : null}
              <Row k={isQA ? t("delivery_fee") : pick(lang, `الشحن (${quote.weightKg} كغ)`, `Shipping (${quote.weightKg} kg)`)} v={isQA && !zone ? "..." : quote.deliveryFee ? m(quote.deliveryFee) : t("free")} />
              <div className="flex justify-between border-t border-gold/15 pt-3 text-lg">
                <dt>{t("total")}</dt>
                <dd className="text-goldhi tabular-nums">{m(quote.total)}</dd>
              </div>
              {cur !== "QAR" ? (
                <p className="text-xs text-muted">
                  {pick(lang, `الأسعار محولة من الريال القطري (${money(quote.total, lang)}). تدفع بعملتك.`, `Converted from Qatari riyals (${money(quote.total, lang)}). You pay in your currency.`)}
                </p>
              ) : null}
              {isQA && settings.freeDeliveryOver > 0 ? (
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
            {busy ? t("placing") : method === "card" ? pick(lang, "متابعة إلى الدفع", "Continue to payment") : t("place_order")}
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
