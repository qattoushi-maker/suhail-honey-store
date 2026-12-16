import { useRouterState } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import CloseIcon from "@material-symbols/svg-400/outlined/close.svg?react";

import { useLang } from "../lib/i18n";
import { claimWelcome } from "../lib/store.functions";

export const WELCOME_KEY = "suhail_welcome_code";
const SEEN_KEY = "suhail_welcome_seen";

const TXT = {
  ar: {
    badge: "خصم 10%",
    eyebrow: "أول طلب",
    title: "خصم 10% على طلبك الأول",
    body: "اترك بريدك الإلكتروني ويظهر لك كود الخصم فورا. يعمل على كل منتجات سهيل.",
    cta: "أريد الخصم",
    no: "لا، شكرا",
    note: "نستخدم بريدك لنخبرك بجديد المواسم والعروض فقط.",
    done: "هذا كود خصمك",
    doneBody: "سيطبق تلقائيا عند إتمام الطلب. يستخدم مرة واحدة.",
    copy: "نسخ الكود",
    copied: "تم النسخ",
    shop: "ابدأ التسوق",
    usedTitle: "شكرا لعودتك",
    usedBody: "عرض الطلب الأول متاح للعملاء الجدد فقط، وسنرسل لك عروضنا القادمة.",
    err: "تأكد من البريد وحاول مرة أخرى.",
  },
  en: {
    badge: "10% off",
    eyebrow: "First order",
    title: "10% off your first order",
    body: "Leave your email and your code appears right away. It works on everything at Suhail.",
    cta: "Get my 10%",
    no: "No thanks",
    note: "We use your email only to tell you about new harvests and offers.",
    done: "Here is your code",
    doneBody: "It is applied automatically at checkout. One use only.",
    copy: "Copy code",
    copied: "Copied",
    shop: "Start shopping",
    usedTitle: "Welcome back",
    usedBody: "The first-order offer is for new customers only. We will send you our next offers.",
    err: "Check your email and try again.",
  },
};

export function WelcomeOffer() {
  const lang = useLang();
  const t = TXT[lang];
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [code, setCode] = useState("");
  const [used, setUsed] = useState(false);
  const [err, setErr] = useState(false);
  const [copied, setCopied] = useState(false);

  const blocked = pathname.startsWith("/admin") || pathname.startsWith("/checkout") || pathname.startsWith("/order") || pathname.startsWith("/driver") || pathname.startsWith("/t/");

  useEffect(() => {
    if (blocked) return;
    let seen = false;
    try {
      seen = !!window.localStorage.getItem(SEEN_KEY) || !!window.localStorage.getItem(WELCOME_KEY);
    } catch {
      seen = true;
    }
    if (seen) return;
    const timer = setTimeout(() => setOpen(true), 7000);
    return () => clearTimeout(timer);
  }, [blocked]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  function close() {
    setOpen(false);
    try {
      window.localStorage.setItem(SEEN_KEY, "1");
    } catch {
      /* ignore */
    }
  }

  if (!open || blocked) return null;

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-ground/75 p-4 backdrop-blur-sm" role="dialog" aria-modal="true" aria-labelledby="welcome-title" onClick={close}>
      <div
        className="relative grid w-full max-w-3xl overflow-hidden rounded-3xl border border-gold/25 bg-navy shadow-2xl md:grid-cols-[0.9fr_1.1fr] motion-safe:animate-in motion-safe:fade-in motion-safe:zoom-in-95"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="relative hidden bg-blush md:block">
          <img src="/assets/products/luban-honey.jpg" alt="" width={900} height={900} className="h-full w-full object-cover" />
          <span className="absolute start-5 top-5 rounded-lg bg-ground px-3 py-1.5 text-sm font-semibold text-goldhi">{t.badge}</span>
        </div>
        <div className="p-8 md:p-10">
          <button type="button" onClick={close} aria-label={lang === "ar" ? "إغلاق" : "Close"} className="absolute end-4 top-4 rounded-full p-1.5 text-cream/70 hover:text-goldhi">
            <CloseIcon className="h-6 w-6" />
          </button>
          {code || used ? (
            used && !code ? (
              <>
                <h2 id="welcome-title" className="font-display text-4xl leading-tight text-cream">{t.usedTitle}</h2>
                <p className="mt-4 leading-relaxed text-muted">{t.usedBody}</p>
                <button type="button" onClick={close} className="mt-8 rounded-xl border border-gold/40 px-6 py-3 text-cream hover:border-goldhi">
                  {t.shop}
                </button>
              </>
            ) : (
              <>
                <p className="text-sm font-semibold text-gold">{t.eyebrow}</p>
                <h2 id="welcome-title" className="mt-2 font-display text-4xl leading-tight text-cream">{t.done}</h2>
                <div className="mt-6 flex items-center justify-between gap-3 rounded-2xl border border-dashed border-gold/60 bg-ground px-5 py-4">
                  <span dir="ltr" className="font-mono text-xl tracking-wider text-goldhi">{code}</span>
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        await navigator.clipboard.writeText(code);
                        setCopied(true);
                      } catch {
                        setCopied(false);
                      }
                    }}
                    className="text-sm text-cream underline decoration-gold/50 underline-offset-4"
                  >
                    {copied ? t.copied : t.copy}
                  </button>
                </div>
                <p className="mt-4 text-sm leading-relaxed text-muted">{t.doneBody}</p>
                <button type="button" onClick={close} className="mt-8 w-full rounded-xl bg-gold py-3.5 font-semibold text-ground hover:bg-goldhi active:translate-y-[1px]">
                  {t.shop}
                </button>
              </>
            )
          ) : (
            <>
              <p className="text-sm font-semibold text-gold">{t.eyebrow}</p>
              <h2 id="welcome-title" className="mt-2 font-display text-4xl leading-[1.2] text-cream md:text-5xl">{t.title}</h2>
              <p className="mt-4 leading-relaxed text-cream/80">{t.body}</p>
              <form
                className="mt-7 flex flex-col gap-3 sm:flex-row"
                onSubmit={async (e) => {
                  e.preventDefault();
                  setBusy(true);
                  setErr(false);
                  try {
                    const r = await claimWelcome({ data: { email } });
                    if (r.ok && r.code) {
                      setCode(r.code);
                      setUsed(r.used);
                      try {
                        window.localStorage.setItem(WELCOME_KEY, r.code);
                      } catch {
                        /* ignore */
                      }
                    } else setUsed(true);
                  } catch {
                    setErr(true);
                  } finally {
                    setBusy(false);
                  }
                }}
              >
                <label htmlFor="welcome-email" className="sr-only">
                  Email
                </label>
                <input
                  id="welcome-email"
                  type="email"
                  required
                  dir="ltr"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@email.com"
                  className="min-w-0 flex-1 rounded-xl border border-gold/30 bg-ground px-4 py-3 text-cream placeholder:text-muted focus:border-gold focus:outline-none"
                />
                <button type="submit" disabled={busy} className="rounded-xl bg-gold px-6 py-3 font-semibold text-ground transition hover:bg-goldhi active:translate-y-[1px] disabled:opacity-60">
                  {t.cta}
                </button>
              </form>
              {err ? <p className="mt-2 text-sm text-red-300">{t.err}</p> : null}
              <button type="button" onClick={close} className="mt-5 text-sm text-cream/70 underline underline-offset-4 hover:text-cream">
                {t.no}
              </button>
              <p className="mt-6 text-xs leading-relaxed text-muted">{t.note}</p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
