import { Link, createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useLang, useT } from "../../lib/i18n";
import { orderPayState, payOrder } from "../../lib/store.functions";
import { money, pick, waLink } from "../../lib/site";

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
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  useEffect(() => {
    try {
      const raw = window.sessionStorage.getItem("suhail_last_order");
      if (raw) {
        const d = JSON.parse(raw) as { number: string; text: string; whatsapp: string };
        if (d.number === number) setInfo(d);
      }
    } catch {
      /* ignore */
    }
  }, [number]);

  const paid = st?.payment_status === "paid";
  const needsCard = !!st && st.payment === "card" && !paid && st.status !== "cancelled";
  const isLink = !!st && st.payment === "link" && !paid;

  async function payNow() {
    setBusy(true);
    setErr("");
    try {
      const r = await payOrder({ data: { number, lang } });
      if (r.ok) {
        window.location.href = r.url;
        return;
      }
    } catch {
      /* fall through */
    }
    setErr(pick(lang, "تعذر فتح صفحة الدفع، حاول مرة أخرى أو تواصل معنا.", "Could not open the payment page. Try again or contact us."));
    setBusy(false);
  }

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
            {pick(lang, "طلبك محجوز. ادفع الآن بالبطاقة لنبدأ بتجهيزه.", "Your order is reserved. Pay by card now so we can start preparing it.")}
          </p>
          <button type="button" onClick={payNow} disabled={busy} className="mt-6 rounded-xl bg-gold px-8 py-4 text-lg font-semibold text-ground hover:bg-goldhi disabled:opacity-50">
            {busy ? t("placing") : `${pick(lang, "ادفع الآن", "Pay now")} · ${money(st!.total, lang)}`}
          </button>
          <p className="mt-3 text-xs text-muted">Visa · Mastercard · Apple Pay · mada · KNET · Benefit</p>
          {err ? <p className="mt-3 text-sm text-red-300">{err}</p> : null}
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
