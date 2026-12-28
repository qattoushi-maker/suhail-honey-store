import { Link, createFileRoute, useRouter } from "@tanstack/react-router";
import { useState } from "react";
import { Field, PageTitle, inputCls } from "../components/store";
import { useWishlist } from "../lib/cart";
import { useLang, useT } from "../lib/i18n";
import { login, logout, me, myOrders, myPoints, register, updateProfile } from "../lib/store.functions";
import { STATUS_LABELS, money, pick, type OrderStatus } from "../lib/site";

export const Route = createFileRoute("/account")({
  loader: async () => {
    const customer = await me();
    const [orders, points] = customer ? await Promise.all([myOrders(), myPoints()]) : [[], null];
    return { customer, orders, points };
  },
  head: () => ({ meta: [{ title: "حسابي | Account | Suhail" }, { name: "robots", content: "noindex" }] }),
  component: Account,
});

function Account() {
  const { customer, orders, points } = Route.useLoaderData();
  const t = useT();
  const lang = useLang();
  const router = useRouter();
  const wish = useWishlist();
  if (!customer) return <AuthForms onDone={async () => { await router.invalidate(); wish.reload(); }} />;
  return (
    <>
      <PageTitle title={`${pick(lang, "أهلا", "Hello")} ${customer.name}`} />
      <div className="mx-auto mt-10 grid max-w-7xl gap-10 px-4 md:grid-cols-[1.5fr_1fr] md:px-8">
        <section>
          <h2 className="text-lg font-semibold text-gold">{t("my_orders")}</h2>
          {orders.length ? (
            <ul className="mt-4 divide-y divide-gold/15 border-y border-gold/15">
              {orders.map((o) => {
                const s = (o.status as OrderStatus) in STATUS_LABELS ? (o.status as OrderStatus) : "new";
                return (
                  <li key={o.number} className="flex flex-wrap items-center justify-between gap-3 py-4">
                    <div>
                      <p dir="ltr" className="font-mono text-goldhi">{o.number}</p>
                      <p className="text-sm text-muted">{o.created_at.slice(0, 10)}</p>
                    </div>
                    <span className="rounded-full border border-gold/30 px-3 py-1 text-sm">{pick(lang, STATUS_LABELS[s].ar, STATUS_LABELS[s].en)}</span>
                    <span className="tabular-nums">{money(o.total, lang)}</span>
                    <Link to="/track" search={{ n: o.number }} className="text-sm text-goldhi underline underline-offset-4">{t("nav_track")}</Link>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="mt-4 text-muted">{t("no_orders")}</p>
          )}
        </section>
        <aside className="space-y-6">
          {points?.enabled ? (
            <div className="rounded-2xl border border-gold/30 bg-gold/5 p-5">
              <p className="text-sm text-goldhi">{pick(lang, "نقاط سهيل", "Suhail points")}</p>
              <p className="mt-1 font-display text-4xl text-cream tabular-nums">{points.balance}</p>
              <p className="mt-2 text-sm text-cream/75">
                {pick(
                  lang,
                  `تكسب ${points.perQar} نقطة عن كل ريال في طلباتك بعد وصولها. كل 100 نقطة = ${points.valuePer100} ر.ق خصم تستخدمه في صفحة إتمام الطلب.`,
                  `You earn ${points.perQar} point per QAR on orders once delivered. Every 100 points = QAR ${points.valuePer100} off, used at checkout.`,
                )}
              </p>
              {points.history.length ? (
                <ul className="mt-3 space-y-1 text-xs text-muted">
                  {points.history.map((h, i) => (
                    <li key={i} className="flex justify-between gap-2">
                      <span>
                        {h.reason === "earn" ? pick(lang, "مكتسبة", "Earned") : h.reason === "spend" ? pick(lang, "مستخدمة", "Used") : h.reason === "refund" ? pick(lang, "مستردة", "Returned") : h.reason}
                        {h.number ? <span dir="ltr"> · {h.number}</span> : null}
                      </span>
                      <span className={`tabular-nums ${h.points < 0 ? "text-red-200" : "text-emerald-200"}`} dir="ltr">{h.points > 0 ? `+${h.points}` : h.points}</span>
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>
          ) : null}
          <Profile name={customer.name} phone={customer.phone} email={customer.email} />
          <button
            type="button"
            onClick={async () => {
              await logout();
              await router.invalidate();
              wish.reload();
            }}
            className="text-sm text-muted underline underline-offset-4 hover:text-cream"
          >
            {t("logout")}
          </button>
        </aside>
      </div>
    </>
  );
}

function Profile({ name: n0, phone: p0, email }: { name: string; phone: string; email: string }) {
  const t = useT();
  const [name, setName] = useState(n0);
  const [phone, setPhone] = useState(p0);
  const [saved, setSaved] = useState(false);
  return (
    <form
      className="space-y-4 rounded-2xl border border-gold/15 bg-navy p-6"
      onSubmit={async (e) => {
        e.preventDefault();
        await updateProfile({ data: { name, phone } });
        setSaved(true);
      }}
    >
      <h2 className="text-lg font-semibold text-gold">{t("profile")}</h2>
      <p dir="ltr" className="text-start text-sm text-muted">{email}</p>
      <Field label={t("name")} htmlFor="p-name">
        <input id="p-name" value={name} onChange={(e) => { setName(e.target.value); setSaved(false); }} className={inputCls} />
      </Field>
      <Field label={t("phone")} htmlFor="p-phone">
        <input id="p-phone" dir="ltr" value={phone} onChange={(e) => { setPhone(e.target.value); setSaved(false); }} className={inputCls} />
      </Field>
      <button type="submit" className="rounded-xl border border-gold/50 px-5 py-2.5 text-sm text-goldhi hover:bg-gold/10">
        {saved ? t("saved") : t("save")}
      </button>
    </form>
  );
}

function AuthForms({ onDone }: { onDone: () => Promise<void> }) {
  const t = useT();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <div className="flex gap-6 border-b border-gold/15">
        {(["login", "register"] as const).map((m) => (
          <button key={m} type="button" onClick={() => { setMode(m); setErr(""); }} className={`-mb-px border-b-2 pb-3 font-display text-2xl ${mode === m ? "border-gold text-cream" : "border-transparent text-muted"}`}>
            {t(m)}
          </button>
        ))}
      </div>
      <form
        className="mt-8 space-y-5"
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          setErr("");
          try {
            const r = mode === "login" ? await login({ data: { email, password } }) : await register({ data: { name, email, phone, password } });
            if (!r.ok) setErr(r.error === "too_many" ? t("too_many") : r.error === "email_taken" ? t("email_taken") : t("wrong_login"));
            else await onDone();
          } catch {
            setErr(t("error_generic"));
          } finally {
            setBusy(false);
          }
        }}
      >
        {mode === "register" ? (
          <>
            <Field label={t("name")} htmlFor="a-name">
              <input id="a-name" required minLength={2} value={name} onChange={(e) => setName(e.target.value)} className={inputCls} />
            </Field>
            <Field label={t("phone")} htmlFor="a-phone">
              <input id="a-phone" dir="ltr" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} className={inputCls} />
            </Field>
          </>
        ) : null}
        <Field label={t("email")} htmlFor="a-email">
          <input id="a-email" dir="ltr" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className={inputCls} />
        </Field>
        <Field label={t("password")} htmlFor="a-pass">
          <input id="a-pass" dir="ltr" type="password" required minLength={mode === "register" ? 8 : 1} autoComplete={mode === "login" ? "current-password" : "new-password"} value={password} onChange={(e) => setPassword(e.target.value)} className={inputCls} />
          {mode === "register" ? <p className="mt-1 text-xs text-muted">{t("password_hint")}</p> : null}
        </Field>
        {err ? <p className="text-sm text-red-300" role="alert">{err}</p> : null}
        <button type="submit" disabled={busy} className="w-full rounded-xl bg-cream py-3.5 font-semibold text-ground hover:bg-goldhi disabled:opacity-60">
          {t(mode)}
        </button>
      </form>
    </div>
  );
}
