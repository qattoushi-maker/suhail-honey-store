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
  head: ({ loaderData, match }) => {
    if (!loaderData) return {};
    const lang = (match as { context?: { lang?: string } }).context?.lang === "en" ? "en" : "ar";
    const { cat, products } = loaderData;
    const SEO: Record<string, { ar: [string, string]; en: [string, string] }> = {
      honey: {
        ar: ["عسل طبيعي في قطر: سدر، سمر، لبان، صرب، جرجير | سهيل للعسل", "تسوق عسل السدر والسمر واللبان والصرب والمشط العربي والصمغ العربي والبقدونس والجرجير وغيرها من سهيل للعسل. عسل طبيعي بحجمي 250 غ و500 غ، توصيل لكل قطر والخليج."],
        en: ["Natural Honey in Qatar: Sidr, Samar, Frankincense, Sarb | Suhail Honey", "Shop sidr, samar, frankincense, sarb, Arabic comb, gum arabic, parsley and arugula honey and more from Suhail Honey. Natural honey in 250 g and 500 g, delivered across Qatar and the GCC."],
      },
      beauty: {
        ar: ["منتجات تجميل بالعسل في قطر | سهيل للعسل", "قناع العسل للبشرة، زيت العسل للشعر، مقشر الجسم ورذاذ العود والعسل من سهيل. توصيل لكل قطر."],
        en: ["Honey Beauty Products in Qatar | Suhail Honey", "Honey face mask, honey hair oil, body scrub and oud honey mist from Suhail. Delivered across Qatar."],
      },
      special: {
        ar: ["زعفران وأعشاب وهدايا عسل في قطر | سهيل للعسل", "زعفران، بابونج، لويزة، سماق ومجموعات هدايا العسل من سهيل للعسل. توصيل لكل قطر والدفع عند الاستلام."],
        en: ["Saffron, Herbs and Honey Gifts in Qatar | Suhail Honey", "Saffron, chamomile, lemon verbena, sumac and honey gift sets from Suhail Honey. Delivered across Qatar, cash on delivery."],
      },
    };
    const seo = SEO[cat.id]?.[lang];
    const title = seo?.[0] ?? `${cat.ar} | ${cat.en} | Suhail`;
    const desc = seo?.[1] ?? `${cat.sub_ar}. ${cat.sub_en}.`;
    return {
      meta: [{ title }, { name: "description", content: desc }, { property: "og:title", content: title }, { property: "og:description", content: desc }],
      scripts: [
        {
          type: "application/ld+json",
          children: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "CollectionPage",
            name: title,
            url: `${SITE_URL}/c/${cat.id}`,
            mainEntity: {
              "@type": "ItemList",
              itemListElement: products.slice(0, 30).map((p, i) => ({ "@type": "ListItem", position: i + 1, url: `${SITE_URL}/p/${p.slug}`, name: lang === "en" ? p.name_en : p.name_ar })),
            },
          }),
        },
      ],
    };
  },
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
