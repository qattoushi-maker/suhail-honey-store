import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { adminLatestOrder } from "../lib/admin.functions";
import { useA } from "./admin-ui";

function chime() {
  try {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new Ctx();
    [880, 1175, 1568].forEach((f, i) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = "sine";
      o.frequency.value = f;
      const t0 = ctx.currentTime + i * 0.18;
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(0.35, t0 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.5);
      o.connect(g).connect(ctx.destination);
      o.start(t0);
      o.stop(t0 + 0.55);
    });
    setTimeout(() => void ctx.close(), 1500);
  } catch {
    /* sound blocked */
  }
}

/** Polls for new orders while the admin panel is open: sound, banner, browser notification. */
export function OrderAlert({ onOpen }: { onOpen: () => void }) {
  const a = useA();
  const qc = useQueryClient();
  const last = useRef<number | null>(null);
  const aRef = useRef(a);
  aRef.current = a;
  const [fresh, setFresh] = useState<{ number: string; total: number; name: string } | null>(null);
  const [perm, setPerm] = useState<string>("default");

  useEffect(() => {
    if (typeof Notification !== "undefined") setPerm(Notification.permission);
    let stop = false;
    const tick = async () => {
      const a = aRef.current;
      try {
        const r = await adminLatestOrder();
        const id = r.latest?.id ?? 0;
        document.title = `${r.newCount ? `(${r.newCount}) ` : ""}${a("لوحة التحكم | سهيل", "Admin | Suhail")}`;
        if (last.current !== null && id > last.current && r.latest) {
          setFresh(r.latest);
          chime();
          void qc.invalidateQueries({ queryKey: ["orders"] });
          void qc.invalidateQueries({ queryKey: ["dash"] });
          if (typeof Notification !== "undefined" && Notification.permission === "granted") {
            try {
              new Notification(a("طلب جديد في سهيل", "New Suhail order"), { body: `${r.latest.number} · ${r.latest.name} · ${r.latest.total} QAR`, icon: "/icon-192.png" });
            } catch {
              /* ignore */
            }
          }
        }
        last.current = id;
      } catch {
        /* offline or signed out */
      }
      if (!stop) timer = window.setTimeout(tick, 20000);
    };
    let timer = window.setTimeout(tick, 500);
    return () => {
      stop = true;
      window.clearTimeout(timer);
    };
  }, [qc]);

  return (
    <>
      {perm === "default" ? (
        <button
          type="button"
          onClick={async () => {
            chime();
            try {
              setPerm(await Notification.requestPermission());
            } catch {
              setPerm("denied");
            }
          }}
          className="rounded-lg border border-gold/40 px-2.5 py-1 text-xs text-goldhi"
        >
          {a("تفعيل تنبيه الطلبات 🔔", "Turn on order alerts 🔔")}
        </button>
      ) : null}
      {fresh ? (
        <div role="alert" className="fixed inset-x-4 top-4 z-[80] mx-auto flex max-w-lg items-center gap-3 rounded-2xl border border-gold bg-gold px-5 py-4 text-ground shadow-2xl">
          <span className="text-2xl" aria-hidden>🔔</span>
          <div className="min-w-0 flex-1">
            <p className="font-semibold">{a("طلب جديد!", "New order!")}</p>
            <p className="truncate text-sm" dir="auto">{fresh.number} · {fresh.name} · {fresh.total} QAR</p>
          </div>
          <button type="button" onClick={() => { setFresh(null); onOpen(); }} className="rounded-lg bg-ground px-3 py-1.5 text-sm text-goldhi">{a("عرض", "Open")}</button>
          <button type="button" onClick={() => setFresh(null)} aria-label="close" className="px-1 text-xl">×</button>
        </div>
      ) : null}
    </>
  );
}
