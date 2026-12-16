import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";

import { driverDelivered, driverInfo, driverPing } from "../../lib/delivery.functions";
import { useLang } from "../../lib/i18n";
import { SLOTS, money, pick } from "../../lib/site";

export const Route = createFileRoute("/driver/$token")({
  loader: ({ params }) => driverInfo({ data: { token: params.token } }).catch(() => null),
  head: () => ({ meta: [{ title: "Suhail driver" }, { name: "robots", content: "noindex, nofollow" }] }),
  component: DriverPage,
});

type WakeLock = { release: () => Promise<void> };

function DriverPage() {
  const { token } = Route.useParams();
  const info = Route.useLoaderData();
  const lang = useLang();
  const [sharing, setSharing] = useState(false);
  const [last, setLast] = useState<{ lat: number; lng: number; at: number } | null>(null);
  const [err, setErr] = useState("");
  const [done, setDone] = useState(info?.order.status === "delivered");
  const watch = useRef<number | null>(null);
  const lastSent = useRef(0);
  const lock = useRef<WakeLock | null>(null);

  const stop = () => {
    if (watch.current != null) navigator.geolocation.clearWatch(watch.current);
    watch.current = null;
    setSharing(false);
    void lock.current?.release().catch(() => undefined);
    lock.current = null;
  };
  useEffect(() => stop, []);

  if (!info) return <p className="px-4 py-24 text-center text-cream">{pick(lang, "الرابط غير صحيح", "Invalid link")}</p>;
  const o = info.order;
  const navUrl = o.dest_lat != null ? `https://www.google.com/maps/dir/?api=1&destination=${o.dest_lat},${o.dest_lng}` : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${o.address}, ${o.zone.split(" | ")[1] ?? o.zone}, Qatar`)}`;

  const start = async () => {
    setErr("");
    if (!("geolocation" in navigator)) return setErr(pick(lang, "الهاتف لا يدعم تحديد الموقع", "This phone cannot share location"));
    try {
      const wl = (navigator as Navigator & { wakeLock?: { request: (t: "screen") => Promise<WakeLock> } }).wakeLock;
      if (wl) lock.current = await wl.request("screen");
    } catch {
      /* optional */
    }
    setSharing(true);
    watch.current = navigator.geolocation.watchPosition(
      (p) => {
        const now = Date.now();
        const pt = { lat: Math.round(p.coords.latitude * 1e6) / 1e6, lng: Math.round(p.coords.longitude * 1e6) / 1e6 };
        setLast({ ...pt, at: now });
        if (now - lastSent.current < 12000) return;
        lastSent.current = now;
        void driverPing({ data: { token, ...pt } })
          .then((r) => {
            if (r.done) {
              setDone(true);
              stop();
            }
          })
          .catch(() => undefined);
      },
      (e) => {
        setErr(e.code === 1 ? pick(lang, "اسمح للمتصفح بالوصول إلى موقعك ثم حاول مرة أخرى", "Allow location access in the browser, then try again") : pick(lang, "تعذر تحديد الموقع، تأكد من تشغيل GPS", "Could not get your location; check GPS is on"));
        stop();
      },
      { enableHighAccuracy: true, maximumAge: 5000, timeout: 30000 },
    );
  };

  const slot = SLOTS.find((s) => s.id === o.slot);
  return (
    <div className="mx-auto max-w-md px-4 py-8">
      <p className="text-sm text-gold">{pick(lang, "صفحة المندوب", "Driver page")} · سهيل</p>
      <p dir="ltr" className="mt-1 text-start font-mono text-2xl text-goldhi">{o.number}</p>
      <div className="mt-5 space-y-2 rounded-2xl border border-gold/20 bg-navy p-5 text-sm">
        <p className="text-lg font-semibold text-cream">{o.name}</p>
        <a href={`tel:${o.phone.replace(/\s/g, "")}`} dir="ltr" className="block text-start text-goldhi underline underline-offset-4">{o.phone}</a>
        <p className="text-cream/85">{pick(lang, o.zone.split(" | ")[0], o.zone.split(" | ")[1] ?? o.zone)}، {o.address}</p>
        {slot ? <p className="text-muted">{pick(lang, slot.ar, slot.en)}</p> : null}
        {o.notes ? <p className="text-muted">{o.notes}</p> : null}
        <ul className="border-t border-gold/15 pt-2 text-cream/80">
          {info.items.map((it, i) => <li key={i}>{it.name.split(" | ")[0]} · {it.variant_label.split(" | ")[0]} ×{it.qty}</li>)}
        </ul>
        {info.collect ? <p className="rounded-lg bg-gold/15 px-3 py-2 font-semibold text-goldhi">{pick(lang, "تحصيل عند الاستلام", "Collect on delivery")}: {money(info.collect, lang)}</p> : <p className="text-emerald-300">{pick(lang, "مدفوع مسبقا", "Already paid")}</p>}
        <a href={navUrl} target="_blank" rel="noopener noreferrer" className="mt-2 block rounded-xl border border-gold/40 py-3 text-center text-goldhi">🧭 {pick(lang, "افتح الطريق في خرائط Google", "Open directions in Google Maps")}</a>
      </div>

      {done ? (
        <p className="mt-6 rounded-xl border border-emerald-400/30 bg-emerald-400/10 px-4 py-3 text-center text-emerald-200">{pick(lang, "تم تسليم الطلب. شكرا لك!", "Order delivered. Thank you!")}</p>
      ) : (
        <div className="mt-6 space-y-3">
          {!sharing ? (
            <button type="button" onClick={() => void start()} className="w-full rounded-xl bg-gold py-4 text-lg font-semibold text-ground">
              📍 {pick(lang, "ابدأ التوصيل وشارك موقعي", "Start delivery and share my location")}
            </button>
          ) : (
            <div className="rounded-xl border border-emerald-400/30 bg-emerald-400/10 p-4 text-center text-emerald-200">
              <span className="me-2 inline-block h-2.5 w-2.5 animate-pulse rounded-full bg-emerald-400 align-middle" />
              {pick(lang, "العميل يرى موقعك الآن. أبق هذه الصفحة مفتوحة.", "The customer can see you now. Keep this page open.")}
              {last ? <span dir="ltr" className="mt-1 block text-xs text-emerald-200/70">{last.lat}, {last.lng}</span> : null}
              <button type="button" onClick={stop} className="mt-3 block w-full text-sm text-cream/70 underline">{pick(lang, "إيقاف المشاركة", "Stop sharing")}</button>
            </div>
          )}
          {err ? <p className="text-center text-sm text-red-300" role="alert">{err}</p> : null}
          <button
            type="button"
            onClick={async () => {
              if (!window.confirm(pick(lang, "تأكيد تسليم الطلب للعميل؟", "Confirm the order was delivered?"))) return;
              const r = await driverDelivered({ data: { token } }).catch(() => null);
              if (r?.ok) {
                setDone(true);
                stop();
              }
            }}
            className="w-full rounded-xl border border-emerald-400/50 py-3.5 font-semibold text-emerald-200"
          >
            ✓ {pick(lang, "تم التسليم", "Delivered")}
          </button>
          <p className="text-center text-xs text-muted">{pick(lang, "تتوقف المشاركة إذا أغلقت الصفحة أو قفلت الهاتف.", "Sharing stops if you close this page or lock the phone.")}</p>
        </div>
      )}
    </div>
  );
}
