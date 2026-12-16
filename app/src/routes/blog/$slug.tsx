import { Link, createFileRoute, notFound } from "@tanstack/react-router";
import { PostBody } from "../../components/post-body";
import { useLang } from "../../lib/i18n";
import { SITE_URL, pick } from "../../lib/site";
import { getPost } from "../../lib/store.functions";

export const Route = createFileRoute("/blog/$slug")({
  loader: async ({ params }) => {
    const r = await getPost({ data: { slug: params.slug } });
    if (!r) throw notFound();
    return r;
  },
  head: ({ loaderData, params, match }) => {
    if (!loaderData) return {};
    const en = (match as { context?: { lang?: string } }).context?.lang === "en";
    const p = loaderData.post;
    const title = `${en ? p.title_en || p.title_ar : p.title_ar} | ${en ? "Suhail Honey" : "سهيل للعسل"}`;
    const desc = en ? p.excerpt_en || p.excerpt_ar : p.excerpt_ar;
    const url = `${SITE_URL}/blog/${params.slug}`;
    const img = p.image.startsWith("http") ? p.image : `${SITE_URL}${p.image}`;
    return {
      meta: [
        { title },
        { name: "description", content: desc },
        { property: "og:title", content: title },
        { property: "og:description", content: desc },
        { property: "og:type", content: "article" },
        { property: "og:image", content: img },
        { property: "article:published_time", content: p.published_at.replace(" ", "T") + "Z" },
      ],
      scripts: [
        {
          type: "application/ld+json",
          children: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "BlogPosting",
            headline: en ? p.title_en || p.title_ar : p.title_ar,
            description: desc,
            image: [img],
            datePublished: p.published_at.replace(" ", "T") + "Z",
            dateModified: p.updated_at.replace(" ", "T") + "Z",
            inLanguage: en ? "en" : "ar",
            mainEntityOfPage: url,
            author: { "@type": "Organization", name: "Suhail Honey", url: SITE_URL },
            publisher: { "@id": `${SITE_URL}/#org` },
          }),
        },
      ],
    };
  },
  component: PostPage,
});

function PostPage() {
  const { post: p, more } = Route.useLoaderData();
  const lang = useLang();
  const body = lang === "en" && p.body_en ? p.body_en : p.body_ar;
  const date = new Date(p.published_at.replace(" ", "T") + "Z").toLocaleDateString(lang === "ar" ? "ar-QA-u-nu-latn" : "en-GB", { day: "numeric", month: "long", year: "numeric" });
  return (
    <article className="pb-10">
      <div className="mx-auto max-w-3xl px-4 pt-10 md:px-8">
        <nav aria-label="breadcrumb" className="text-sm text-muted">
          <Link to="/" className="hover:text-goldhi">{pick(lang, "الرئيسية", "Home")}</Link>
          <span className="mx-2">/</span>
          <Link to="/blog" className="hover:text-goldhi">{pick(lang, "المدونة", "Blog")}</Link>
        </nav>
        <h1 className="mt-5 font-display text-4xl leading-tight text-cream md:text-5xl">{pick(lang, p.title_ar, p.title_en || p.title_ar)}</h1>
        <p className="mt-4 text-lg leading-relaxed text-cream/70">{pick(lang, p.excerpt_ar, p.excerpt_en || p.excerpt_ar)}</p>
        <p className="mt-4 text-sm text-muted">{pick(lang, "سهيل للعسل", "Suhail Honey")} · {date}</p>
      </div>
      <div className="mx-auto mt-8 max-w-5xl px-4 md:px-8">
        <img src={p.image} alt="" width={1500} height={1000} className="aspect-[3/2] w-full rounded-3xl object-cover" />
      </div>
      <div className="mx-auto mt-10 max-w-3xl px-4 md:px-8">
        <PostBody text={body} />
        {p.health ? (
          <p className="mt-10 rounded-2xl border border-gold/20 bg-navy p-5 text-sm leading-relaxed text-cream/75">
            {pick(
              lang,
              "هذا المقال للتثقيف العام وليس نصيحة طبية. استشر طبيبك قبل استخدام العسل لأي غرض علاجي، خاصة للأطفال والحوامل ومرضى السكري ومن لديهم حساسية.",
              "This article is general information, not medical advice. Ask your doctor before using honey for any health purpose, especially for children, pregnant women, people with diabetes or allergies.",
            )}
          </p>
        ) : null}
        <div className="mt-10 flex flex-wrap items-center gap-4 rounded-2xl border border-gold/20 p-6">
          <p className="flex-1 text-cream">{pick(lang, "اكتشف عسل سهيل الطبيعي، يصلك في قطر والخليج.", "Discover natural Suhail honey, delivered in Qatar and the GCC.")}</p>
          {p.slug.startsWith("about-") ? (
            <Link to="/p/$slug" params={{ slug: p.slug.slice(6) }} className="rounded-xl bg-gold px-5 py-3 font-semibold text-ground hover:bg-goldhi">
              {pick(lang, "اطلب هذا النوع", "Order this honey")}
            </Link>
          ) : null}
          <Link to="/c/$category" params={{ category: "honey" }} className={p.slug.startsWith("about-") ? "rounded-xl border border-gold/40 px-5 py-3 font-semibold text-goldhi hover:bg-gold/10" : "rounded-xl bg-gold px-5 py-3 font-semibold text-ground hover:bg-goldhi"}>
            {pick(lang, "تسوق العسل", "Shop honey")}
          </Link>
        </div>
      </div>
      {more.length ? (
        <div className="mx-auto mt-16 max-w-7xl px-4 md:px-8">
          <h2 className="font-display text-3xl text-cream">{pick(lang, "مقالات أخرى", "More articles")}</h2>
          <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {more.map((m) => (
              <Link key={m.slug} to="/blog/$slug" params={{ slug: m.slug }} className="group overflow-hidden rounded-2xl border border-gold/15 bg-navy">
                <img src={m.image} alt="" loading="lazy" width={1500} height={1000} className="aspect-[3/2] w-full object-cover transition duration-500 group-hover:scale-[1.04]" />
                <h3 className="p-5 font-display text-xl leading-snug text-cream">{pick(lang, m.title_ar, m.title_en || m.title_ar)}</h3>
              </Link>
            ))}
          </div>
        </div>
      ) : null}
    </article>
  );
}
