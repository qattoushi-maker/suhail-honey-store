import { createFileRoute } from "@tanstack/react-router";
import { VipGifts } from "../components/vip-gifts";
import { getPublicSettings, listProducts } from "../lib/store.functions";

export const Route = createFileRoute("/vip-gifts")({
  loader: async () => {
    const [products, settings] = await Promise.all([listProducts({ data: {} }), getPublicSettings()]);
    return { products, giftVip: settings?.giftVip ?? { vip: 0, vvip: 0 } };
  },
  head: () => ({
    meta: [{ title: "هدايا VIP | VIP gifts | Suhail" }, { name: "description", content: "باقة النخبة والباقة الملكية من سهيل بسعر مميز، أو صندوق VIP على ذوقك. Luxury honey gift boxes from Suhail." }],
  }),
  component: () => {
    const d = Route.useLoaderData();
    return <VipGifts products={d.products} giftVip={d.giftVip} />;
  },
});
