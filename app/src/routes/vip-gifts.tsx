import { createFileRoute } from "@tanstack/react-router";
import { VipGifts } from "../components/vip-gifts";
import { getPublicSettings, listProducts } from "../lib/store.functions";

export const Route = createFileRoute("/vip-gifts")({
  loader: async () => {
    const [products, settings] = await Promise.all([listProducts({ data: {} }), getPublicSettings()]);
    return { products, giftVip: settings?.giftVip ?? { vip: 0, vvip: 0 } };
  },
  head: () => ({
    meta: [{ title: "هدايا VIP | VIP gifts | Suhail" }, { name: "description", content: "صناديق هدايا VIP وVVIP فاخرة من سهيل: أربع علب عسل من اختيارك بسعر ثابت. Luxury VIP honey gift boxes." }],
  }),
  component: () => {
    const d = Route.useLoaderData();
    return <VipGifts products={d.products} giftVip={d.giftVip} />;
  },
});
