import { Link, createFileRoute, useRouter } from "@tanstack/react-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { useLang, useT } from "../../lib/i18n";
import { confirmEmbeddedPayment, orderPayState, startEmbeddedPayment } from "../../lib/store.functions";
import { money, moneyIn, pick, waLink, type CurrencyCode } from "../../lib/site";
import { track } from "../../lib/track";

export const Route = createFileRoute("/order/$number")({
  validateSearch: (s: Record<string, unknown>): { pay?: "ok" | "failed" } => ({
    pay: s.pay === "ok" || s.pay === "failed" ? s.pay : undefined,
  }),
  loader: ({ params }) => orderPayState({ data: { number: params.number } }).catch(() => null),
  head: () => ({ meta: [{ title: "تم استلام طلبك | Order received | Suhail" }, { name: "robots", content: "noindex" }] }),
  component: OrderDone,
});

function OrderDone() {
  const { number } = Route.useParams();
  const { pay } = Route.useSearch();
  const st = Route.useLoaderData();
  const t = useT();
  const lang = useLang();
  const [info, setInfo] = useState<{ text: string; whatsapp: string } | null>(null);
  useEffect(() => {
    try {
      const raw = window.sessionStorage.getItem("suhail_last_order");
      if (raw) {
        const d = JSON.parse(raw) as { number: string; text: string; whatsapp: string };
        if (d.number === number) {
          setInfo(d);
          const once = `suhail_tracked_${number}`;
          if (!window.sessionStorage.getItem(once)) {
            window.sessionStorage.setItem(once, "1");
            track("purchase", { value: (d as { total?: number }).total ?? 0, order: number });
          }
        }
      }
    } catch {
      /* ignore */
    }
  }, [number]);

  const paid = st?.payment_status === "paid";
  const needsCard = !!st && st.payment === "card" && !paid && st.status !== "cancelled";
  const isLink = !!st && st.payment === "link" && !paid;

  return (
    <div className="mx-auto max-w-xl px-4 py-24 text-center">
      <img src="/assets/icons/star.png" alt="" width={160} height={160} className="mx-auto h-20 w-20" />
      <h1 className="mt-6 font-display text-4xl leading-tight text-cream">
        {needsCard ? pick(lang, "خطوة أخيرة: الدفع", "One last step: payment") : t("order_thanks")}
      </h1>
      <p className="mt-6 text-sm text-muted">{t("order_number")}</p>
      <p dir="ltr" className="mt-1 font-mono text-2xl tracking-wider text-goldhi">{number}</p>

      {paid ? (
        <p className="mx-auto mt-6 max-w-[46ch] rounded-xl border border-emerald-400/30 bg-emerald-400/10 px-4 py-3 text-emerald-200">
          {pick(lang, "تم الدفع بنجاح. سنجهز طلبك ونرسل لك رقم الشحنة.", "Payment received. We will prepare your order and send you the tracking number.")}
          {st?.pay_test ? " (TEST)" : ""}
        </p>
      ) : null}
      {pay === "failed" && !paid ? (
        <p className="mx-auto mt-6 max-w-[46ch] rounded-xl border border-red-400/30 bg-red-400/10 px-4 py-3 text-red-200" role="alert">
          {pick(lang, "لم تكتمل عملية الدفع. يمكنك المحاولة مرة أخرى.", "The payment was not completed. You can try again.")}
        </p>
      ) : null}

      {needsCard ? (
        <div className="mt-8">
          <p className="mx-auto max-w-[46ch] leading-relaxed text-cream/80">
            {pick(lang, "طلبك محجوز. أدخل بيانات البطاقة هنا لإتمام الدفع.", "Your order is reserved. Enter your card details here to complete payment.")}
          </p>
          <p className="mt-3 text-2xl text-goldhi tabular-nums">
            {st!.currency && st!.currency !== "QAR" && st!.total_local > 0 ? moneyIn(st!.total_local, st!.currency as CurrencyCode, lang) : money(st!.total, lang)}
          </p>
          <CardForm number={number} lang={lang} />
        </div>
      ) : isLink ? (
        <p className="mx-auto mt-6 max-w-[46ch] leading-relaxed text-cream/80">
          {pick(lang, "سنرسل لك رابط الدفع على واتساب خلال ساعات العمل، ونشحن طلبك بعد الدفع.", "We will send you a payment link on WhatsApp during working hours and ship once it is paid.")}
        </p>
      ) : !paid ? (
        <p className="mx-auto mt-6 max-w-[46ch] leading-relaxed text-cream/80">{t("order_next")}</p>
      ) : null}

      <div className="mt-10 flex flex-col items-center gap-4">
        {info?.whatsapp && !needsCard ? (
          <a href={waLink(info.whatsapp, info.text)} target="_blank" rel="noopener noreferrer" className="rounded-xl bg-[#1f8f55] px-6 py-3.5 font-semibold text-white hover:brightness-110">
            {t("send_wa")}
          </a>
        ) : null}
        <Link to="/track" search={{ n: number }} className="border-b border-gold pb-0.5 text-goldhi">
          {t("nav_track")}
        </Link>
        <Link to="/shop" className="text-sm text-cream/70 hover:text-cream">{t("continue_shopping")}</Link>
      </div>
    </div>
  );
}


declare global {
  interface Window {
    myfatoorah?: { init: (cfg: Record<string, unknown>) => void };
  }
}

function loadScript(src: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const old = document.querySelector<HTMLScriptElement>(`script[data-mf="${src}"]`);
    if (old) {
      if (window.myfatoorah) resolve();
      else old.addEventListener("load", () => resolve());
      return;
    }
    const el = document.createElement("script");
    el.src = src;
    el.async = true;
    el.dataset.mf = src;
    el.onload = () => resolve();
    el.onerror = () => reject(new Error("script"));
    document.head.appendChild(el);
  });
}

function CardForm({ number, lang }: { number: string; lang: "ar" | "en" }) {
  const router = useRouter();
  const [state, setState] = useState<"loading" | "ready" | "checking" | "error" | "done">("loading");
  const [test, setTest] = useState(false);
  const [round, setRound] = useState(0);
  const started = useRef(-1);

  const confirm = useCallback(async () => {
    setState("checking");
    for (let i = 0; i < 6; i++) {
      try {
        const r = await confirmEmbeddedPayment({ data: { number } });
        if (r.paid) {
          setState("done");
          await router.invalidate();
          return;
        }
      } catch {
        /* retry */
      }
      await new Promise((res) => setTimeout(res, 1500));
    }
    setState("error");
  }, [number, router]);

  useEffect(() => {
    if (started.current === round) return;
    started.current = round;
    let live = true;
    (async () => {
      setState("loading");
      try {
        const s = await startEmbeddedPayment({ data: { number, lang } });
        if (!s.ok || !live) {
          if (live) setState("error");
          return;
        }
        setTest(s.test);
        await loadScript(s.script);
        const box = document.getElementById("mf-form");
        if (box) box.innerHTML = "";
        window.myfatoorah?.init({
          sessionId: s.sessionId,
          containerId: "mf-form",
          shouldHandlePaymentUrl: true,
          callback: () => void confirm(),
        });
        if (live) setState("ready");
      } catch {
        if (live) setState("error");
      }
    })();
    return () => {
      live = false;
    };
  }, [number, lang, round, confirm]);

  return (
    <div className="mx-auto mt-6 max-w-md text-start">
      {test ? <p className="mb-2 text-center text-xs text-amber-200">TEST · {lang === "ar" ? "وضع تجريبي، لا يخصم أي مبلغ" : "Sandbox mode, no money is taken"}</p> : null}
      <div className="min-h-[220px] overflow-hidden rounded-2xl bg-white p-3 text-neutral-900 shadow-xl">
        <div id="mf-form" />
        {state === "loading" ? <div className="h-48 animate-pulse rounded-xl bg-neutral-100" /> : null}
      </div>
      {state === "checking" ? <p className="mt-3 text-center text-sm text-cream/80">{lang === "ar" ? "جار التحقق من الدفع..." : "Checking your payment..."}</p> : null}
      {state === "error" ? (
        <div className="mt-3 text-center">
          <p className="text-sm text-red-300" role="alert">{lang === "ar" ? "لم يكتمل الدفع. يمكنك المحاولة مرة أخرى." : "The payment did not go through. You can try again."}</p>
          <button type="button" onClick={() => setRound((r) => r + 1)} className="mt-2 rounded-xl border border-gold/50 px-5 py-2 text-goldhi">
            {lang === "ar" ? "حاول مرة أخرى" : "Try again"}
          </button>
        </div>
      ) : null}
      <p className="mt-3 text-center text-xs text-muted">🔒 {lang === "ar" ? "دفع آمن عبر MyFatoorah. لا نحتفظ ببيانات بطاقتك." : "Secure payment by MyFatoorah. We never store your card."}</p>
    </div>
  );
}
