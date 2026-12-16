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

export type MapPoint = { id: string; lat: number; lng: number; kind: "driver" | "home"; label?: string };

/** Map that keeps markers in place and moves them as positions change. */
export function LiveMap({ points, className = "" }: { points: MapPoint[]; className?: string }) {
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<LMap | null>(null);
  const markers = useRef(new Map<string, LMarker>());
  const fitted = useRef("");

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
      markers.current.clear();
      fitted.current = "";
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function draw() {
    const L = window.L;
    const m = map.current;
    if (!L || !m) return;
    for (const p of points) {
      const cur = markers.current.get(p.id);
      if (cur) cur.setLatLng([p.lat, p.lng]);
      else {
        const html = pinHtml(p.kind === "driver" ? "#C49A6C" : "#0B1B36", p.kind === "driver" ? "🛵" : "🏠") + (p.label ? `<div style="position:absolute;top:40px;left:50%;transform:translateX(-50%);white-space:nowrap;background:#0B1B36;color:#F4E9DD;font:600 11px system-ui;padding:2px 6px;border-radius:6px;direction:ltr">${p.label.replace(/[<>&]/g, "")}</div>` : "");
        markers.current.set(p.id, L.marker([p.lat, p.lng], { icon: L.divIcon({ html: `<div style="position:relative">${html}</div>`, className: "", iconSize: [38, 38], iconAnchor: [19, 19] }) }).addTo(m));
      }
    }
    for (const [id, mk] of markers.current) {
      if (!points.some((p) => p.id === id)) {
        (mk as unknown as { remove: () => void }).remove();
        markers.current.delete(id);
      }
    }
    const key = points.map((p) => p.id).sort().join(",");
    if (key && fitted.current !== key) {
      const pts = points.map((p) => [p.lat, p.lng] as [number, number]);
      if (pts.length === 1) m.setView(pts[0], 15);
      else m.fitBounds(L.latLngBounds(pts), { padding: [50, 50], maxZoom: 16 });
      fitted.current = key;
    }
  }

  useEffect(draw, [JSON.stringify(points)]);

  return <div ref={box} className={`isolate z-0 overflow-hidden rounded-2xl bg-surface ${className}`} />;
}
