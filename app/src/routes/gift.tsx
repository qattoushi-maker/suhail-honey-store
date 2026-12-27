import { createFileRoute } from "@tanstack/react-router";
import { GiftBuilder } from "../components/gift-builder";
import { getPublicSettings, listProducts } from "../lib/store.functions";

export const Route = createFileRoute("/gift")({
  loader: async () => {
    const [products, settings] = await Promise.all([listProducts({ data: {} }), getPublicSettings()]);
    return { products, giftVip: settings?.giftVip ?? { vip: 0, vvip: 0 } };
  },
  head: () => ({
    meta: [{ title: "اصنع هديتك | Build a gift | Suhail" }, { name: "description", content: "اختر العلبة والمحتويات وبطاقة الإهداء. Build your own honey gift box." }],
  }),
  component: () => {
    const d = Route.useLoaderData();
    return <GiftBuilder products={d.products} giftVip={d.giftVip} />;
  },
});
