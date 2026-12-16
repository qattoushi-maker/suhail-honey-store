import { Link, createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Field, PageTitle, inputCls } from "../components/store";
import { useLang, useT } from "../lib/i18n";
import { trackOrder } from "../lib/store.functions";
import { SITE_URL, STATUS_LABELS, money, pick, type OrderStatus } from "../lib/site";

export const Route = createFileRoute("/track")({
  validateSearch: (s: Record<string, unknown>): { n?: string } => ({ n: typeof s.n === "string" ? s.n.slice(0, 30) : undefined }),
  head: () => ({ meta: [{ title: "تتبع طلبك | Track order | Suhail" }] }),
  component: Track,
});

type Res = Awaited<ReturnType<typeof trackOrder>>;

function Track() {
  const t = useT();
  const lang = useLang();
  const { n } = Route.useSearch();
  const [number, setNumber] = useState(n ?? "");
  const [phone, setPhone] = useState("");
  const [res, setRes] = useState<Res | undefined>(undefined);
  const [busy, setBusy] = useState(false);
  const flow: OrderStatus[] = ["new", "confirmed", "preparing", "out_for_delivery", "delivered"];
  const status = (res?.order.status ?? "new") as OrderStatus;
  const idx = flow.indexOf(status);
  return (
    <>
      <PageTitle title={t("track_title")} sub={t("track_sub")} />
      <div className="mx-auto max-w-7xl px-4 md:px-8">
        <form
          className="mt-8 grid max-w-2xl gap-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end"
          onSubmit={async (e) => {
            e.preventDefault();
            setBusy(true);
            try {
              setRes(await trackOrder({ data: { number, phone } }));
            } catch {
              setRes(null);
            } finally {
              setBusy(false);
            }
          }}
        >
          <Field label={t("order_number")} htmlFor="t-num">
            <input id="t-num" dir="ltr" required value={number} onChange={(e) => setNumber(e.target.value)} placeholder="SH-261215-0000" className={inputCls} />
          </Field>
          <Field label={t("phone")} htmlFor="t-phone">
            <input id="t-phone" dir="ltr" type="tel" required value={phone} onChange={(e) => setPhone(e.target.value)} className={inputCls} />
          </Field>
          <button type="submit" disabled={busy} className="rounded-xl border border-gold px-6 py-3 text-goldhi hover:bg-gold hover:text-ground disabled:opacity-50">
            {t("track_btn")}
          </button>
        </form>
        {res === null ? <p className="mt-6 text-red-300">{t("not_found")}</p> : null}
        {res ? (
          <div className="mt-10 max-w-3xl rounded-2xl border border-gold/15 bg-navy p-6 md:p-8">
            <div className="flex flex-wrap items-baseline justify-between gap-3">
              <p dir="ltr" className="font-mono text-xl text-goldhi">{String(res.order.number)}</p>
              <p className="text-cream">
                {t("status")}: <span className="text-goldhi">{pick(lang, STATUS_LABELS[status].ar, STATUS_LABELS[status].en)}</span>
              </p>
            </div>
            {res.trackToken && status !== "cancelled" && status !== "returned" ? (
              <Link to="/t/$token" params={{ token: res.trackToken }} className="mt-5 inline-flex items-center gap-2 rounded-xl bg-gold px-5 py-3 font-semibold text-ground hover:bg-goldhi">
                📍 {status === "out_for_delivery" ? pick(lang, "شاهد موقع المندوب على الخريطة", "See the driver on the map") : pick(lang, "صفحة التتبع المباشر", "Live tracking page")}
              </Link>
            ) : null}
            {idx >= 0 ? (
              <ol className="mt-8 grid grid-cols-5 gap-2">
                {flow.map((s, i) => (
                  <li key={s} className="text-center">
                    <div className={`mx-auto h-1.5 rounded-full ${i <= idx ? "bg-gold" : "bg-surface"}`} />
                    <p className={`mt-2 text-xs ${i <= idx ? "text-cream" : "text-muted"}`}>{pick(lang, STATUS_LABELS[s].ar, STATUS_LABELS[s].en)}</p>
                  </li>
                ))}
              </ol>
            ) : null}
            <ul className="mt-8 space-y-2 border-t border-gold/15 pt-6 text-sm">
              {res.items.map((it, i) => (
                <li key={i} className="flex justify-between gap-4">
                  <span className="text-cream/85">
                    {pick(lang, it.name.split(" | ")[0], it.name.split(" | ")[1] ?? it.name)} x{it.qty}
                  </span>
                  <span className="tabular-nums">{money(it.price * it.qty, lang)}</span>
                </li>
              ))}
            </ul>
            <dl className="mt-4 space-y-1 border-t border-gold/15 pt-4 text-sm text-cream/80">
              {Number(res.order.discount) ? (
                <div className="flex justify-between"><dt>{t("discount")}</dt><dd>- {money(Number(res.order.discount), lang)}</dd></div>
              ) : null}
              {Number(res.order.extras_fee) ? (
                <div className="flex justify-between"><dt>{t("wrap_fee")}</dt><dd>{money(Number(res.order.extras_fee), lang)}</dd></div>
              ) : null}
              <div className="flex justify-between">
                <dt>{t("delivery_fee")}</dt>
                <dd>{Number(res.order.delivery_fee) ? money(Number(res.order.delivery_fee), lang) : t("free")}</dd>
              </div>
            </dl>
            <p className="mt-3 flex justify-between border-t border-gold/15 pt-4 text-lg">
              <span>{t("total")}</span>
              <span className="text-goldhi">{money(Number(res.order.total), lang)}</span>
            </p>
          </div>
        ) : null}
      </div>
    </>
  );
}
