import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";

import { adminUpdateOrder } from "../lib/admin.functions";
import { adminDeliveries, adminDriverPing, type DeliveryRow } from "../lib/delivery.functions";
import { useLang } from "../lib/i18n";
import { SLOTS, STATUS_LABELS, money, pick, type OrderStatus } from "../lib/site";
import { Card, Empty, Skeleton, useA } from "./admin-ui";
import { LiveMap, type MapPoint } from "./live-map";

const FRESH_MIN = 15;
type WakeLock = { release: () => Promise<void> };

function minutesAgo(at: string) {
  if (!at) return null;
  const ms = Date.parse(at.replace(" ", "T") + "Z");
  return Number.isFinite(ms) ? Math.max(0, Math.round((Date.now() - ms) / 60000)) : null;
}

export function DeliveryTab() {
  const a = useA();
  const lang = useLang();
  const qc = useQueryClient();
  const { data, refetch } = useQuery({ queryKey: ["deliveries"], queryFn: () => adminDeliveries(), refetchInterval: 15000 });
  const [sharingId, setSharingId] = useState<number | null>(null);
  const [err, setErr] = useState("");
  const watch = useRef<number | null>(null);
  const lastSent = useRef(0);
  const lock = useRef<WakeLock | null>(null);

  const stop = () => {
    if (watch.current != null) navigator.geolocation.clearWatch(watch.current);
    watch.current = null;
    setSharingId(null);
    void lock.current?.release().catch(() => undefined);
    lock.current = null;
  };
  useEffect(() => stop, []);

  const start = async (id: number) => {
    stop();
    setErr("");
    if (!("geolocation" in navigator)) return setErr(a("هذا الجهاز لا يدعم تحديد الموقع", "This device cannot share location"));
    try {
      const wl = (navigator as Navigator & { wakeLock?: { request: (t: "screen") => Promise<WakeLock> } }).wakeLock;
      if (wl) lock.current = await wl.request("screen");
    } catch {
      /* optional */
    }
    setSharingId(id);
    lastSent.current = 0;
    watch.current = navigator.geolocation.watchPosition(
      (p) => {
        const now = Date.now();
        if (now - lastSent.current < 12000) return;
        lastSent.current = now;
        const lat = Math.round(p.coords.latitude * 1e6) / 1e6;
        const lng = Math.round(p.coords.longitude * 1e6) / 1e6;
        void adminDriverPing({ data: { id, lat, lng } })
          .then((r) => {
            if (r.done) stop();
            void refetch();
          })
          .catch(() => undefined);
      },
      (e) => {
        setErr(e.code === 1 ? a("اسمح للمتصفح بالوصول إلى موقعك ثم حاول مرة أخرى", "Allow location access in the browser, then try again") : a("تعذر تحديد الموقع، تأكد من تشغيل GPS", "Could not get the location; check GPS is on"));
        stop();
      },
      { enableHighAccuracy: true, maximumAge: 5000, timeout: 30000 },
    );
  };

  const delivered = async (o: DeliveryRow) => {
    if (!window.confirm(a(`تأكيد تسليم الطلب ${o.number}؟`, `Confirm order ${o.number} was delivered?`))) return;
    if (sharingId === o.id) stop();
    await adminUpdateOrder({ data: { id: o.id, status: "delivered" } });
    await refetch();
    void qc.invalidateQueries({ queryKey: ["orders"] });
    void qc.invalidateQueries({ queryKey: ["dash"] });
  };

  const live = (data ?? []).filter((o) => o.status === "out_for_delivery" && o.driver_lat != null && (minutesAgo(o.driver_at) ?? 99) < FRESH_MIN);
  const points: MapPoint[] = live.map((o) => ({ id: `d${o.id}`, lat: o.driver_lat as number, lng: o.driver_lng as number, kind: "driver", label: `${o.number.slice(-4)} · ${o.driver_name}` }));

  return (
    <div className="space-y-5">
      <Card title={a("المندوبون على الخريطة", "Drivers on the map")}>
        {points.length ? (
          <LiveMap points={points} className="h-[320px] w-full md:h-[420px]" />
        ) : (
          <Empty text={a("لا يوجد مندوب يشارك موقعه الآن", "No one is sharing their location right now")} />
        )}
        <p className="mt-3 text-xs leading-relaxed text-muted">
          {a(
            "يظهر هنا فقط داخل لوحة التحكم، ولا يراه العملاء. من يوصل الطلب يفتح هذا التبويب على هاتفه بحسابه في الفريق ويضغط «ابدأ التوصيل». تتوقف المشاركة إذا أغلق الصفحة أو قفل الهاتف.",
            "This shows only inside the admin panel; customers never see it. Whoever delivers opens this tab on their phone with their team account and taps Start delivery. Sharing stops if they close the page or lock the phone.",
          )}
        </p>
      </Card>
      {sharingId ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-400/30 bg-emerald-400/10 px-4 py-3 text-sm text-emerald-200">
          <span>
            <span className="me-2 inline-block h-2.5 w-2.5 animate-pulse rounded-full bg-emerald-400 align-middle" />
            {a("يتم مشاركة موقعك الآن للطلب", "Sharing your location for order")} <bdi>{data?.find((o) => o.id === sharingId)?.number}</bdi>
          </span>
          <button type="button" onClick={stop} className="rounded-lg border border-emerald-300/40 px-3 py-1.5">{a("إيقاف المشاركة", "Stop sharing")}</button>
        </div>
      ) : null}
      {err ? <p className="text-sm text-red-300" role="alert">{err}</p> : null}

      {!data ? (
        <Skeleton />
      ) : !data.length ? (
        <Empty text={a("لا توجد طلبات للتوصيل داخل قطر الآن", "No Qatar orders waiting for delivery")} />
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {data.map((o) => {
            const st = o.status as OrderStatus;
            const ago = minutesAgo(o.driver_at);
            const collect = o.payment === "cod" && o.payment_status !== "paid";
            const zone = pick(lang, o.zone.split(" | ")[0], o.zone.split(" | ")[1] ?? o.zone);
            const nav = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${o.address}, ${o.zone.split(" | ")[1] ?? o.zone}, Qatar`)}`;
            const slot = SLOTS.find((s) => s.id === o.slot);
            return (
              <div key={o.id} className={`space-y-2 rounded-2xl border bg-navy p-4 text-sm ${sharingId === o.id ? "border-emerald-400/60" : "border-gold/15"}`}>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p dir="ltr" className="text-start font-mono text-goldhi">{o.number}</p>
                    <p className="font-semibold text-cream">{o.name}</p>
                  </div>
                  <span className={`rounded-full px-2.5 py-1 text-xs ${st === "out_for_delivery" ? "bg-gold/20 text-goldhi" : st === "delivered" ? "bg-emerald-400/15 text-emerald-200" : "bg-surface text-cream/80"}`}>
                    {pick(lang, STATUS_LABELS[st]?.ar ?? st, STATUS_LABELS[st]?.en ?? st)}
                  </span>
                </div>
                <a href={`tel:${o.phone.replace(/\s/g, "")}`} dir="ltr" className="block text-start text-goldhi underline underline-offset-4">{o.phone}</a>
                <p className="text-cream/85">{zone}، {o.address}</p>
                {slot ? <p className="text-xs text-muted">{pick(lang, slot.ar, slot.en)}</p> : null}
                {o.notes ? <p className="text-xs text-muted">{o.notes}</p> : null}
                <p className={collect ? "font-semibold text-goldhi" : "text-emerald-300"}>
                  {collect ? `${a("تحصيل عند الاستلام", "Collect on delivery")}: ${money(o.total, lang)}` : o.payment_status === "paid" ? a("مدفوع", "Paid") : a("لم يدفع بعد", "Not paid yet")}
                </p>
                {o.driver_lat != null && ago != null ? (
                  <a href={`https://www.google.com/maps?q=${o.driver_lat},${o.driver_lng}`} target="_blank" rel="noopener noreferrer" className="block text-xs text-muted underline underline-offset-4">
                    🛵 {o.driver_name || a("المندوب", "Driver")} · {ago < 1 ? a("الآن", "now") : pick(lang, `قبل ${ago} دقيقة`, `${ago} min ago`)}
                  </a>
                ) : null}
                {st !== "delivered" ? (
                  <div className="flex flex-wrap gap-2 pt-1">
                    {sharingId === o.id ? (
                      <button type="button" onClick={stop} className="rounded-lg border border-emerald-400/50 px-3 py-2 text-emerald-200">{a("إيقاف المشاركة", "Stop sharing")}</button>
                    ) : (
                      <button type="button" onClick={() => void start(o.id)} className="rounded-lg bg-gold px-3 py-2 font-semibold text-ground">📍 {a("ابدأ التوصيل وشارك موقعي", "Start delivery and share my location")}</button>
                    )}
                    <a href={nav} target="_blank" rel="noopener noreferrer" className="rounded-lg border border-gold/30 px-3 py-2">🧭 {a("الطريق", "Directions")}</a>
                    <button type="button" onClick={() => void delivered(o)} className="rounded-lg border border-emerald-400/40 px-3 py-2 text-emerald-200">✓ {a("تم التسليم", "Delivered")}</button>
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
