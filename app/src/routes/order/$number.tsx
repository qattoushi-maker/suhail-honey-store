import { Link, createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useT } from "../../lib/i18n";
import { waLink } from "../../lib/site";

export const Route = createFileRoute("/order/$number")({
  head: () => ({ meta: [{ title: "تم استلام طلبك | Order received | Suhail" }, { name: "robots", content: "noindex" }] }),
  component: OrderDone,
});

function OrderDone() {
  const { number } = Route.useParams();
  const t = useT();
  const [info, setInfo] = useState<{ text: string; whatsapp: string } | null>(null);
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
  return (
    <div className="mx-auto max-w-xl px-4 py-24 text-center">
      <img src="/assets/icons/star.png" alt="" width={160} height={160} className="mx-auto h-20 w-20" />
      <h1 className="mt-6 font-display text-4xl leading-tight text-cream">{t("order_thanks")}</h1>
      <p className="mt-6 text-sm text-muted">{t("order_number")}</p>
      <p dir="ltr" className="mt-1 font-mono text-2xl tracking-wider text-goldhi">{number}</p>
      <p className="mx-auto mt-6 max-w-[46ch] leading-relaxed text-cream/80">{t("order_next")}</p>
      <div className="mt-10 flex flex-col items-center gap-4">
        {info?.whatsapp ? (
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
