import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Field, PageTitle, inputCls } from "../components/store";
import { useLang, useT } from "../lib/i18n";
import { getPublicSettings, sendMessage } from "../lib/store.functions";
import { SITE_URL, pick, waLink } from "../lib/site";

export const Route = createFileRoute("/contact")({
  validateSearch: (s: Record<string, unknown>): { topic?: "special" | "support" } => ({ topic: s.topic === "special" || s.topic === "support" ? (s.topic as "special" | "support") : undefined }),
  loader: () => getPublicSettings(),
  head: ({ match }) => {
    const en = (match as { context?: { lang?: string } }).context?.lang === "en";
    return { meta: [{ title: en ? 'Contact us | Suhail Honey Qatar' : 'تواصل معنا | سهيل للعسل' }, { name: "description", content: en ? 'Contact Suhail Honey in Souq Waqif Al Wakrah by WhatsApp or our form for special orders and corporate quantities.' : 'تواصل مع سهيل للعسل في سوق واقف الوكرة عبر واتساب أو نموذج التواصل للطلبات الخاصة وكميات الشركات.' }] };
  },
  component: Contact,
});

function Contact() {
  const t = useT();
  const lang = useLang();
  const settings = Route.useLoaderData();
  const { topic } = Route.useSearch();
  const [kind, setKind] = useState<"general" | "special" | "support">(topic ?? "general");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [body, setBody] = useState("");
  const [state, setState] = useState<"idle" | "busy" | "done" | "error">("idle");
  return (
    <>
      <PageTitle title={t("contact_title")} sub={t("contact_sub")} />
      <div className="mx-auto mt-10 grid max-w-7xl gap-12 px-4 md:grid-cols-[1.4fr_1fr] md:px-8">
        {state === "done" ? (
          <p className="font-display text-2xl text-goldhi">{t("sent")}</p>
        ) : (
          <form
            className="space-y-5"
            onSubmit={async (e) => {
              e.preventDefault();
              setState("busy");
              try {
                await sendMessage({ data: { kind, name, phone, email, body, website: "" } });
                setState("done");
              } catch {
                setState("error");
              }
            }}
          >
            <Field label={t("topic")} htmlFor="m-kind">
              <select id="m-kind" value={kind} onChange={(e) => setKind(e.target.value as typeof kind)} className={inputCls}>
                <option value="general">{t("topic_general")}</option>
                <option value="special">{t("topic_special")}</option>
                <option value="support">{t("topic_support")}</option>
              </select>
            </Field>
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label={t("name")} htmlFor="m-name">
                <input id="m-name" required minLength={2} value={name} onChange={(e) => setName(e.target.value)} className={inputCls} />
              </Field>
              <Field label={t("phone")} htmlFor="m-phone">
                <input id="m-phone" dir="ltr" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} className={inputCls} />
              </Field>
            </div>
            <Field label={t("email_opt")} htmlFor="m-email">
              <input id="m-email" dir="ltr" type="email" value={email} onChange={(e) => setEmail(e.target.value)} className={inputCls} />
            </Field>
            <Field label={t("message")} htmlFor="m-body">
              <textarea id="m-body" required minLength={5} rows={6} value={body} onChange={(e) => setBody(e.target.value)} className={inputCls} />
            </Field>
            {state === "error" ? <p className="text-sm text-red-300">{t("error_generic")}</p> : null}
            <button type="submit" disabled={state === "busy"} className="rounded-xl bg-gold px-8 py-3.5 font-semibold text-ground hover:bg-goldhi disabled:opacity-60">
              {t("send")}
            </button>
          </form>
        )}
        <aside className="space-y-4 text-cream/85">
          <p>{pick(lang, settings.address_ar, settings.address_en)}</p>
          <p>{pick(lang, settings.hours_ar, settings.hours_en)}</p>
          {settings.whatsapp ? (
            <a href={waLink(settings.whatsapp, pick(lang, "مرحبا سهيل", "Hello Suhail"))} target="_blank" rel="noopener noreferrer" className="inline-block rounded-xl border border-[#1f8f55] px-5 py-3 text-[#4fd18b] hover:bg-[#1f8f55] hover:text-white">
              WhatsApp
            </a>
          ) : null}
          {settings.email ? <p dir="ltr" className="text-start">{settings.email}</p> : null}
        </aside>
      </div>
    </>
  );
}
