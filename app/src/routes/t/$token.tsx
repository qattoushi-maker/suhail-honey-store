import { Link, createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";

import { LiveMap } from "../../components/live-map";
import { useLang } from "../../lib/i18n";
import { liveTrack } from "../../lib/delivery.functions";
import { STATUS_LABELS, pick, type OrderStatus } from "../../lib/site";

export const Route = createFileRoute("/t/$token")({
  loader: ({ params }) => liveTrack({ data: { token: params.token } }).catch(() => null),
  head: () => ({ meta: [{ title: "تتبع طلبك | Track your order | Suhail" }, { name: "robots", content: "noindex" }] }),
  component: LiveTrackPage,
});

const FLOW: OrderStatus[] = ["new", "confirmed", "preparing", "out_for_delivery", "delivered"];

function ago(at: string, lang: "ar" | "en") {
  const ms = Date.now() - Date.parse(at.replace(" ", "T") + "Z");
  const min = Math.max(0, Math.round(ms / 60000));
  if (min < 1) return pick(lang, "الآن", "just now");
  return pick(lang, `قبل ${min} دقيقة`, `${min} min ago`);
}

function LiveTrackPage() {
  const { token } = Route.useParams();
  const first = Route.useLoaderData();
  const lang = useLang();
  const [d, setD] = useState(first);

  useEffect(() => {
    if (!d || d.status === "delivered" || d.status === "cancelled" || d.status === "returned") return;
    const ms = d.status === "out_for_delivery" ? 15000 : 60000;
    const id = setInterval(() => {
      void liveTrack({ data: { token } }).then((r) => r && setD(r)).catch(() => undefined);
    }, ms);
    return () => clearInterval(id);
  }, [token, d?.status]);

  if (!d) {
    return (
      <div className="mx-auto max-w-xl px-4 py-24 text-center">
        <h1 className="font-display text-3xl text-cream">{pick(lang, "رابط التتبع غير صحيح", "This tracking link is not valid")}</h1>
        <Link to="/track" className="mt-6 inline-block border-b border-gold pb-0.5 text-goldhi">{pick(lang, "ابحث برقم الطلب", "Search by order number")}</Link>
      </div>
    );
  }
  const status = d.status as OrderStatus;
  const idx = FLOW.indexOf(status);
  const gcc = d.country !== "QA";
  const outNow = status === "out_for_delivery";

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 md:py-16">
      <p className="text-sm text-gold">{pick(lang, "تتبع الطلب", "Order tracking")}</p>
      <h1 className="mt-2 font-display text-4xl leading-tight text-cream">
        {status === "delivered"
          ? pick(lang, `وصل طلبك يا ${d.firstName} 🎉`, `Your order has arrived, ${d.firstName} 🎉`)
          : outNow
            ? pick(lang, "طلبك في الطريق إليك", "Your order is on its way")
            : pick(lang, STATUS_LABELS[status]?.ar ?? "", STATUS_LABELS[status]?.en ?? "")}
      </h1>
      <p dir="ltr" className="mt-2 text-start font-mono text-goldhi">{d.number}</p>

      {idx >= 0 ? (
        <ol className="mt-8 grid grid-cols-5 gap-2">
          {FLOW.map((s, i) => (
            <li key={s} className="text-center">
              <div className={`mx-auto h-1.5 rounded-full ${i <= idx ? "bg-gold" : "bg-surface"}`} />
              <p className={`mt-2 text-[11px] leading-tight md:text-xs ${i <= idx ? "text-cream" : "text-muted"}`}>{pick(lang, STATUS_LABELS[s].ar, STATUS_LABELS[s].en)}</p>
            </li>
          ))}
        </ol>
      ) : (
        <p className="mt-6 rounded-xl border border-red-400/30 bg-red-400/10 px-4 py-3 text-red-200">{pick(lang, STATUS_LABELS[status]?.ar ?? "", STATUS_LABELS[status]?.en ?? "")}</p>
      )}

      {outNow && !gcc ? (
        <div className="mt-8">
          {d.driver ? (
            <>
              <LiveMap driver={d.driver} dest={d.dest} className="h-[360px] w-full md:h-[440px]" />
              <p className="mt-3 flex flex-wrap items-center justify-between gap-2 text-sm text-muted">
                <span>
                  <span className="me-2 inline-block h-2.5 w-2.5 animate-pulse rounded-full bg-emerald-400 align-middle" />
                  {pick(lang, "موقع المندوب مباشر", "Driver location, live")} · {ago(d.driver.at, lang)}
                </span>
                <span>🛵 {pick(lang, "المندوب", "Driver")} {d.dest ? `· 🏠 ${pick(lang, "عنوانك", "You")}` : ""}</span>
              </p>
            </>
          ) : (
            <p className="rounded-2xl border border-gold/20 bg-navy p-6 text-cream/85">
              {pick(lang, "خرج طلبك للتوصيل. سيظهر موقع المندوب هنا على الخريطة عندما يبدأ مشاركة موقعه.", "Your order is out for delivery. The driver's location will appear here on the map once they start sharing it.")}
            </p>
          )}
        </div>
      ) : null}

      {gcc && d.trackingNo ? (
        <div className="mt-8 rounded-2xl border border-gold/20 bg-navy p-6">
          <p className="text-sm text-muted">{pick(lang, "رقم الشحنة لدى أرامكس", "Aramex tracking number")}</p>
          <p dir="ltr" className="mt-1 text-start font-mono text-xl text-goldhi">{d.trackingNo}</p>
          <a href={`https://www.aramex.com/track/results?ShipmentNumber=${encodeURIComponent(d.trackingNo)}`} target="_blank" rel="noopener noreferrer" className="mt-4 inline-block rounded-xl bg-gold px-5 py-3 font-semibold text-ground hover:bg-goldhi">
            {pick(lang, "تتبع الشحنة على أرامكس", "Track on Aramex")}
          </a>
        </div>
      ) : null}

      {d.events.length ? (
        <ul className="mt-10 space-y-2 border-t border-gold/15 pt-6 text-sm">
          {[...d.events].reverse().map((e, i) => (
            <li key={i} className="flex justify-between gap-4">
              <span className="text-cream/85">{pick(lang, STATUS_LABELS[e.status as OrderStatus]?.ar ?? e.status, STATUS_LABELS[e.status as OrderStatus]?.en ?? e.status)}</span>
              <span dir="ltr" className="text-muted">{new Date(e.at.replace(" ", "T") + "Z").toLocaleString(lang === "ar" ? "ar-QA-u-nu-latn" : "en-GB", { dateStyle: "medium", timeStyle: "short" })}</span>
            </li>
          ))}
        </ul>
      ) : null}
      <div className="mt-10 flex gap-6 text-sm">
        <Link to="/shop" className="text-cream/70 hover:text-cream">{pick(lang, "متابعة التسوق", "Continue shopping")}</Link>
        <Link to="/contact" className="text-cream/70 hover:text-cream">{pick(lang, "تواصل معنا", "Contact us")}</Link>
      </div>
    </div>
  );
}
