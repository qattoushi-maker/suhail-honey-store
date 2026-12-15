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
  head: () => ({ meta: [{ title: "كل المنتجات | All products | Suhail" }], links: [{ rel: "canonical", href: `${SITE_URL}/shop` }] }),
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
