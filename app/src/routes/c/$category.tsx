import { createFileRoute, notFound } from "@tanstack/react-router";
import { PageTitle } from "../../components/store";
import { ShopGrid, validateShopSearch } from "../../components/shop-grid";
import { useLang } from "../../lib/i18n";
import { listProducts } from "../../lib/store.functions";
import { CATEGORIES, SITE_URL, pick } from "../../lib/site";

export const Route = createFileRoute("/c/$category")({
  validateSearch: validateShopSearch,
  loaderDeps: ({ search }) => search,
  loader: async ({ params, deps }) => {
    const cat = CATEGORIES.find((c) => c.id === params.category);
    if (!cat) throw notFound();
    const products = await listProducts({ data: { category: cat.id, q: deps.q, sort: deps.sort } });
    return { cat, products };
  },
  head: ({ loaderData, params }) => ({
    meta: loaderData
      ? [
          { title: `${loaderData.cat.ar} | ${loaderData.cat.en} | Suhail` },
          { name: "description", content: `${loaderData.cat.sub_ar}. ${loaderData.cat.sub_en}.` },
        ]
      : [],
    links: [{ rel: "canonical", href: `${SITE_URL}/c/${params.category}` }],
  }),
  component: CategoryPage,
});

function CategoryPage() {
  const { cat, products } = Route.useLoaderData();
  const lang = useLang();
  const { category } = Route.useParams();
  return (
    <>
      <PageTitle title={pick(lang, cat.ar, cat.en)} sub={pick(lang, cat.sub_ar, cat.sub_en)} />
      <ShopGrid products={products} search={Route.useSearch()} basePath={`/c/${category}`} />
    </>
  );
}
