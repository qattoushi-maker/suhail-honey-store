import { useEffect, useRef } from "react";

type LatLng = { lat: number; lng: number };
type L = {
  map: (el: HTMLElement, o: Record<string, unknown>) => LMap;
  tileLayer: (url: string, o: Record<string, unknown>) => { addTo: (m: LMap) => void };
  marker: (p: [number, number], o: Record<string, unknown>) => LMarker;
  divIcon: (o: Record<string, unknown>) => unknown;
  latLngBounds: (pts: [number, number][]) => unknown;
};
type LMap = { setView: (p: [number, number], z: number) => void; fitBounds: (b: unknown, o?: Record<string, unknown>) => void; remove: () => void; invalidateSize: () => void };
type LMarker = { addTo: (m: LMap) => LMarker; setLatLng: (p: [number, number]) => void };

declare global {
  interface Window {
    L?: L;
  }
}

const CSS = "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css";
const JS = "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js";
let loading: Promise<L> | null = null;

function loadLeaflet(): Promise<L> {
  if (window.L) return Promise.resolve(window.L);
  if (loading) return loading;
  loading = new Promise((resolve, reject) => {
    if (!document.querySelector(`link[href="${CSS}"]`)) {
      const css = document.createElement("link");
      css.rel = "stylesheet";
      css.href = CSS;
      document.head.appendChild(css);
    }
    const s = document.createElement("script");
    s.src = JS;
    s.async = true;
    s.onload = () => (window.L ? resolve(window.L) : reject(new Error("leaflet")));
    s.onerror = () => {
      loading = null;
      reject(new Error("leaflet"));
    };
    document.head.appendChild(s);
  });
  return loading;
}

const pinHtml = (bg: string, emoji: string) =>
  `<div style="width:38px;height:38px;border-radius:50%;background:${bg};border:3px solid #F4E9DD;box-shadow:0 4px 12px rgba(0,0,0,.35);display:grid;place-items:center;font-size:18px">${emoji}</div>`;

/** Map with the driver (live) and the delivery point. */
export function LiveMap({ driver, dest, className = "" }: { driver: LatLng | null; dest: LatLng | null; className?: string }) {
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<LMap | null>(null);
  const driverM = useRef<LMarker | null>(null);
  const destM = useRef<LMarker | null>(null);
  const fitted = useRef(false);

  useEffect(() => {
    let live = true;
    loadLeaflet()
      .then((L) => {
        if (!live || !box.current || map.current) return;
        const m = L.map(box.current, { zoomControl: true, attributionControl: true });
        L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 19, attribution: "© OpenStreetMap" }).addTo(m);
        m.setView([25.2854, 51.531], 11);
        map.current = m;
        draw();
      })
      .catch(() => undefined);
    return () => {
      live = false;
      map.current?.remove();
      map.current = null;
      driverM.current = null;
      destM.current = null;
      fitted.current = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function draw() {
    const L = window.L;
    const m = map.current;
    if (!L || !m) return;
    if (driver) {
      if (!driverM.current) driverM.current = L.marker([driver.lat, driver.lng], { icon: L.divIcon({ html: pinHtml("#C49A6C", "🛵"), className: "", iconSize: [38, 38], iconAnchor: [19, 19] }) }).addTo(m);
      else driverM.current.setLatLng([driver.lat, driver.lng]);
    }
    if (dest && !destM.current) destM.current = L.marker([dest.lat, dest.lng], { icon: L.divIcon({ html: pinHtml("#0B1B36", "🏠"), className: "", iconSize: [38, 38], iconAnchor: [19, 19] }) }).addTo(m);
    const pts = [driver, dest].filter(Boolean).map((p) => [p!.lat, p!.lng] as [number, number]);
    if (!fitted.current && pts.length) {
      if (pts.length === 1) m.setView(pts[0], 15);
      else m.fitBounds(L.latLngBounds(pts), { padding: [50, 50], maxZoom: 16 });
      fitted.current = true;
    }
  }

  useEffect(draw, [driver?.lat, driver?.lng, dest?.lat, dest?.lng]);

  return <div ref={box} className={`isolate z-0 overflow-hidden rounded-2xl bg-surface ${className}`} />;
}
