import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";

import { Field, PageTitle, PhoneInput, inputCls } from "../components/store";
import { useLang } from "../lib/i18n";
import { pick } from "../lib/site";
import { sendSpecialRequest } from "../lib/store.functions";

export const Route = createFileRoute("/special-request")({
  head: ({ match }) => {
    const en = (match as { context?: { lang?: string } }).context?.lang === "en";
    const title = en ? "Special request | Suhail Honey Qatar" : "طلب خاص | سهيل للعسل";
    const desc = en
      ? "Ask Suhail Honey for a special order: large quantities, corporate gifts, custom boxes or a honey you cannot find in the shop."
      : "اطلب من سهيل للعسل طلبا خاصا: كميات كبيرة، هدايا شركات، علب مخصصة، أو نوع عسل غير موجود في المتجر.";
    return { meta: [{ title }, { name: "description", content: desc }, { property: "og:title", content: title }, { property: "og:description", content: desc }] };
  },
  component: SpecialRequest,
});

function SpecialRequest() {
  const lang = useLang();
  const [name, setName] = useState("");
  const [code, setCode] = useState("+974");
  const [local, setLocal] = useState("");
  const [email, setEmail] = useState("");
  const [body, setBody] = useState("");
  const [trap, setTrap] = useState("");
  const [state, setState] = useState<"idle" | "busy" | "done" | "error">("idle");
  const [err, setErr] = useState("");

  if (state === "done") {
    return (
      <div className="mx-auto max-w-2xl px-4 py-24 text-center">
        <p className="text-5xl">✓</p>
        <h1 className="mt-4 font-display text-4xl text-cream">{pick(lang, "وصلنا طلبك", "We have your request")}</h1>
        <p className="mt-4 leading-relaxed text-cream/80">
          {pick(lang, "شكرا لك. سنراجع طلبك ونتواصل معك على الجوال أو البريد في أقرب وقت.", "Thank you. We will review your request and contact you by phone or email soon.")}
        </p>
      </div>
    );
  }

  return (
    <>
      <PageTitle
        title={pick(lang, "طلب خاص", "Special request")}
        sub={pick(lang, "كميات كبيرة، هدايا شركات ومناسبات، علب مخصصة، أو نوع عسل تبحث عنه؟ اكتب لنا طلبك وسنعود إليك.", "Large quantities, corporate or event gifts, custom boxes, or a honey you are looking for? Tell us and we will get back to you.")}
      />
      <div className="mx-auto mt-10 max-w-2xl px-4 pb-20 md:px-8">
        <form
          className="space-y-5"
          onSubmit={async (e) => {
            e.preventDefault();
            setErr("");
            const phone = `${code} ${local.trim()}`;
            if (local.replace(/\D/g, "").length < 7) return setErr(pick(lang, "اكتب رقم جوال صحيح", "Enter a valid mobile number"));
            if (body.trim().length < 10) return setErr(pick(lang, "اشرح طلبك في سطر أو أكثر", "Describe your request in a line or more"));
            setState("busy");
            try {
              await sendSpecialRequest({ data: { name, phone, email, body, website: trap } });
              setState("done");
            } catch {
              setState("error");
              setErr(pick(lang, "تعذر الإرسال. تأكد من البيانات وحاول مرة أخرى.", "Could not send. Check your details and try again."));
            }
          }}
        >
          <Field label={pick(lang, "الاسم", "Name")} htmlFor="sr-name">
            <input id="sr-name" required minLength={2} maxLength={80} autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} className={inputCls} />
          </Field>
          <Field label={pick(lang, "رقم الجوال", "Mobile number")} htmlFor="sr-phone">
            <PhoneInput id="sr-phone" code={code} local={local} onCode={setCode} onLocal={setLocal} lang={lang} />
          </Field>
          <Field label={pick(lang, "البريد الإلكتروني", "Email")} htmlFor="sr-email">
            <input id="sr-email" type="email" required dir="ltr" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className={inputCls} />
          </Field>
          <Field label={pick(lang, "ما هو طلبك؟", "What would you like?")} htmlFor="sr-body">
            <textarea
              id="sr-body"
              required
              rows={7}
              maxLength={3000}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder={pick(lang, "مثال: 30 علبة هدايا لشركة، كل علبة فيها عسل سدر وسمر 250 غ، مع شعار الشركة، والتسليم قبل نهاية الشهر.", "Example: 30 gift boxes for a company, each with 250 g sidr and samar honey and our logo, delivered before the end of the month.")}
              className={inputCls}
            />
          </Field>
          <input type="text" tabIndex={-1} autoComplete="off" aria-hidden="true" value={trap} onChange={(e) => setTrap(e.target.value)} className="hidden" name="website" />
          {err ? <p className="text-sm text-red-300" role="alert">{err}</p> : null}
          <button type="submit" disabled={state === "busy"} className="w-full rounded-xl bg-gold py-3.5 font-semibold text-ground transition hover:bg-goldhi disabled:opacity-60 sm:w-auto sm:px-10">
            {state === "busy" ? pick(lang, "جار الإرسال...", "Sending...") : pick(lang, "إرسال", "Send")}
          </button>
        </form>
      </div>
    </>
  );
}
