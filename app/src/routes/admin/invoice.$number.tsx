import { createFileRoute } from "@tanstack/react-router";
import { useEffect } from "react";
import { adminOrder } from "../../lib/admin.functions";
import { money } from "../../lib/site";

export const Route = createFileRoute("/admin/invoice/$number")({
  loader: ({ params }) => adminOrder({ data: { number: params.number } }).catch(() => null),
  head: () => ({ meta: [{ title: "فاتورة | Invoice" }, { name: "robots", content: "noindex, nofollow" }] }),
  component: Invoice,
});

function Invoice() {
  const data = Route.useLoaderData();
  useEffect(() => {
    if (data) setTimeout(() => window.print(), 400);
  }, [data]);
  if (!data) return <p className="p-10 text-center">غير مصرح أو الطلب غير موجود | Not authorised or not found</p>;
  const o = data.order;
  return (
    <div className="min-h-dvh bg-white p-10 text-[#0B1B36] print:p-0">
      <div className="mx-auto max-w-2xl">
        <div className="flex items-start justify-between border-b border-[#C49A6C] pb-6">
          <img src="/assets/brand/logo-gold.png" alt="Suhail" width={700} height={850} className="h-24 w-auto" />
          <div className="text-end text-sm">
            <p className="text-xl font-bold">فاتورة | Invoice</p>
            <p dir="ltr">{o.number}</p>
            <p>{o.created_at.slice(0, 10)}</p>
          </div>
        </div>
        <div className="mt-6 text-sm">
          <p className="font-semibold">{o.name}</p>
          <p dir="ltr" className="text-start">{o.phone}</p>
          <p><bdi>{o.zone.split(" | ")[0]}</bdi>، <bdi>{o.address}</bdi></p>
        </div>
        <table className="mt-8 w-full text-sm">
          <thead>
            <tr className="border-b border-[#C49A6C]/50 text-start">
              <th className="py-2 text-start">المنتج | Item</th>
              <th className="py-2">الكمية | Qty</th>
              <th className="py-2 text-end">المبلغ | Amount</th>
            </tr>
          </thead>
          <tbody>
            {data.items.map((i) => (
              <tr key={i.id} className="border-b border-black/5">
                <td className="py-2">
                  {i.name.split(" | ").map((n, k) => (
                    <span key={k} className={k ? "block text-xs text-neutral-500" : "block"}>
                      <bdi>{n}</bdi>
                      {i.variant_label ? <> · <bdi>{i.variant_label.split(" | ")[k] ?? i.variant_label}</bdi></> : null}
                    </span>
                  ))}
                </td>
                <td className="py-2 text-center">{i.qty}</td>
                <td className="py-2 text-end">{money(i.price * i.qty, "en")}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <dl className="ms-auto mt-6 w-64 space-y-1 text-sm">
          <div className="flex justify-between"><dt>Subtotal</dt><dd>{money(o.subtotal, "en")}</dd></div>
          {o.discount ? <div className="flex justify-between"><dt>Discount</dt><dd>- {money(o.discount, "en")}</dd></div> : null}
          {o.extras_fee ? <div className="flex justify-between"><dt>Wrapping</dt><dd>{money(o.extras_fee, "en")}</dd></div> : null}
          <div className="flex justify-between"><dt>Delivery</dt><dd>{money(o.delivery_fee, "en")}</dd></div>
          <div className="flex justify-between border-t border-[#C49A6C] pt-2 text-base font-bold"><dt>Total</dt><dd>{money(o.total, "en")}</dd></div>
        </dl>
        <p className="mt-10 text-center text-xs">سهيل للعسل، سوق واقف الوكرة، قطر | Suhail Honey, Souq Waqif Al Wakrah, Qatar</p>
      </div>
    </div>
  );
}
