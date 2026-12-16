import { Link, createFileRoute } from "@tanstack/react-router";
import { PageTitle } from "../../components/store";
import { useLang } from "../../lib/i18n";
import { SITE_URL, pick } from "../../lib/site";
import { listPosts } from "../../lib/store.functions";

const TAG: Record<string, { ar: string; en: string }> = {
  health: { ar: "صحة", en: "Health" },
  guide: { ar: "دليل العسل", en: "Honey guide" },
  beauty: { ar: "جمال", en: "Beauty" },
};

export const Route = createFileRoute("/blog/")({
  loader: () => listPosts(),
  head: ({ match }) => {
    const en = (match as { context?: { lang?: string } }).context?.lang === "en";
    const title = en ? "Honey blog: benefits, health and guides | Suhail Honey" : "مدونة العسل: الفوائد والصحة والأدلة | سهيل للعسل";
    const desc = en
      ? "Articles about honey benefits, honey and health, how to choose real honey, storing honey and honey beauty tips from Suhail Honey in Qatar."
      : "مقالات عن فوائد العسل، العسل والصحة، كيف تختار العسل الأصلي، حفظ العسل، ونصائح الجمال بالعسل من سهيل للعسل في قطر.";
    return {
      meta: [{ title }, { name: "description", content: desc }, { property: "og:title", content: title }, { property: "og:description", content: desc }],
      scripts: [{ type: "application/ld+json", children: JSON.stringify({ "@context": "https://schema.org", "@type": "Blog", name: title, url: `${SITE_URL}/blog`, publisher: { "@id": `${SITE_URL}/#org` } }) }],
    };
  },
  component: BlogIndex,
});

function BlogIndex() {
  const posts = Route.useLoaderData();
  const lang = useLang();
  const [lead, ...rest] = posts;
  return (
    <div>
      <PageTitle
        title={pick(lang, "مدونة سهيل", "The Suhail blog")}
        sub={pick(lang, "كل ما تريد معرفته عن العسل: فوائده، علاقته بالصحة، أنواعه، وكيف تختاره وتحفظه.", "Everything about honey: its benefits, health, types, and how to choose and store it.")}
      />
      <div className="mx-auto max-w-7xl px-4 pb-10 pt-10 md:px-8">
        {!posts.length ? <p className="text-muted">{pick(lang, "لا توجد مقالات بعد.", "No articles yet.")}</p> : null}
        {lead ? (
          <Link to="/blog/$slug" params={{ slug: lead.slug }} className="group grid overflow-hidden rounded-3xl border border-gold/15 bg-navy md:grid-cols-2">
            <img src={lead.image} alt="" width={1500} height={1000} className="aspect-[3/2] h-full w-full object-cover transition duration-500 group-hover:scale-[1.03]" />
            <div className="flex flex-col justify-center p-6 md:p-10">
              <span className="text-sm text-goldhi">{TAG[lead.tags] ? pick(lang, TAG[lead.tags].ar, TAG[lead.tags].en) : ""}</span>
              <h2 className="mt-3 font-display text-3xl leading-snug text-cream md:text-4xl">{pick(lang, lead.title_ar, lead.title_en || lead.title_ar)}</h2>
              <p className="mt-4 leading-relaxed text-cream/75">{pick(lang, lead.excerpt_ar, lead.excerpt_en || lead.excerpt_ar)}</p>
              <span className="mt-6 text-goldhi">{pick(lang, "اقرأ المقال ←", "Read article →")}</span>
            </div>
          </Link>
        ) : null}
        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {rest.map((p) => (
            <Link key={p.slug} to="/blog/$slug" params={{ slug: p.slug }} className="group overflow-hidden rounded-2xl border border-gold/15 bg-navy">
              <div className="overflow-hidden">
                <img src={p.image} alt="" loading="lazy" width={1500} height={1000} className="aspect-[3/2] w-full object-cover transition duration-500 group-hover:scale-[1.04]" />
              </div>
              <div className="p-5">
                <span className="text-xs text-goldhi">{TAG[p.tags] ? pick(lang, TAG[p.tags].ar, TAG[p.tags].en) : ""}</span>
                <h3 className="mt-2 font-display text-xl leading-snug text-cream">{pick(lang, p.title_ar, p.title_en || p.title_ar)}</h3>
                <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-cream/70">{pick(lang, p.excerpt_ar, p.excerpt_en || p.excerpt_ar)}</p>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
