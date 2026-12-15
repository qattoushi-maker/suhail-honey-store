import { createFileRoute } from "@tanstack/react-router";
import { PageTitle } from "../components/store";
import { ShopGrid, validateShopSearch } from "../components/shop-grid";
import { useT } from "../lib/i18n";
import { listProducts } from "../lib/store.functions";
import { SITE_URL } from "../lib/site";

export const Route = createFileRoute("/shop")({
  validateSearch: validateShopSearch,
  loaderDeps: ({ search }) => search,
  loader: ({ deps }) => listProducts({ data: { q: deps.q, sort: deps.sort } }),
  head: ({ match }) => {
    const en = (match as { context?: { lang?: string } }).context?.lang === "en";
    return { meta: [{ title: en ? 'All products | Suhail Honey Qatar' : 'كل المنتجات | سهيل للعسل قطر' }, { name: "description", content: en ? 'Shop all Suhail Honey products: natural honey, honey beauty, herbs and gifts. Delivered across Qatar, cash on delivery.' : 'تسوق كل منتجات سهيل للعسل: عسل طبيعي، تجميل بالعسل، أعشاب وهدايا. توصيل لكل قطر والدفع عند الاستلام.' }] };
  },
  component: Shop,
});

function Shop() {
  const t = useT();
  const products = Route.useLoaderData();
  return (
    <>
      <PageTitle title={t("shop_all")} />
      <ShopGrid products={products} search={Route.useSearch()} basePath="/shop" />
    </>
  );
}
