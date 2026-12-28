import { Link, createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";

import { ProductCard } from "../components/store";
import { useLang, useT } from "../lib/i18n";
import { getPublicSettings, listProducts } from "../lib/store.functions";
import { CATEGORIES, SITE_URL, VIP_TILE, pick, vipTrays, type CategoryId } from "../lib/site";
import { useComingSoon } from "../lib/coming-soon";

export const Route = createFileRoute("/")({
  loader: async () => {
    try {
      const [featured, settings] = await Promise.all([listProducts({ data: { featured: true } }), getPublicSettings().catch(() => null)]);
      return { featured, homeHidden: settings?.homeHidden ?? [], hasVip: vipTrays(settings?.giftVip).length > 0 };
    } catch {
      return { featured: [], homeHidden: [] as string[], hasVip: false };
    }
  },
  head: () => ({}),
  component: Home,
});

function Home() {
  const { featured, homeHidden, hasVip } = Route.useLoaderData();
  const { isSoon } = useComingSoon();
  const t = useT();
  const lang = useLang();
  const rail = useRef<HTMLDivElement>(null);
  // "Shop by category" tiles: the three categories plus VIP gifts, minus any hidden in admin
  const tiles = [...CATEGORIES, ...(hasVip ? [VIP_TILE] : [])].filter((c) => !(homeHidden as string[]).includes(c.id));
  const scrollRail = (dir: 1 | -1) => {
    const el = rail.current;
    if (!el) return;
    const rtl = lang === "ar" ? -1 : 1;
    el.scrollBy({ left: dir * rtl * el.clientWidth * 0.8, behavior: "smooth" });
  };

  return (
    <>
      {/* Hero: image-first, text over the calm sky */}
      <section className="relative isolate overflow-hidden">
        <div className="relative h-[52dvh] min-h-[320px] md:absolute md:inset-0 md:-z-10 md:h-full">
          <picture>
            <source media="(max-width: 767px)" srcSet="/assets/brand/hero-mobile.jpg?v=12" />
            <img
              src="/assets/brand/hero.jpg?v=12"
              alt={lang === "ar" ? "عسل سهيل: الجرجير واللبان والسدر تحت نجم سهيل" : "Suhail arugula, frankincense and sidr honey under the Suhail star"}
              width={2400}
              height={1128}
              className="h-full w-full object-cover object-center"
              fetchPriority="high"
            />
          </picture>
          <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-ground to-transparent md:hidden" />
          <div className="absolute inset-0 hidden md:block md:bg-[linear-gradient(to_right,rgba(8,21,43,.95),rgba(8,21,43,.6)_40%,transparent_70%)]" />
        </div>
        <div dir="ltr" className="mx-auto flex max-w-7xl items-center justify-start px-5 pb-14 md:min-h-[78dvh] md:px-8 md:py-20">
          <div className="relative z-10 -mt-12 w-full md:mt-0 md:w-[46%]" dir={lang === "ar" ? "rtl" : "ltr"}>
            <p className="mb-3 text-sm tracking-wide text-goldhi">{lang === "ar" ? "سهيل للعسل · قطر" : "Suhail Honey · Qatar"}</p>
            <h1 className="whitespace-pre-line font-display text-[2.6rem] leading-[1.25] text-cream [text-wrap:balance] md:text-6xl lg:text-7xl">
              <span className="sr-only">{lang === "ar" ? "سهيل للعسل: " : "Suhail Honey: "}</span>
              {t("hero_title")}
            </h1>
            <p className="mt-4 max-w-[40ch] text-base leading-relaxed text-cream/80 [text-wrap:pretty] md:mt-5 md:text-lg">{t("hero_sub")}</p>
            <div className="mt-8 flex flex-wrap items-center gap-x-7 gap-y-4 md:mt-9">
              <HeroShopLink label={t("hero_cta")} />
              <Link to="/gift" className="text-sm text-cream/75 underline decoration-gold/40 underline-offset-8 hover:text-goldhi">
                {t("hero_cta2")}
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Categories: three panels of different widths */}
      <section className="mx-auto max-w-7xl px-4 pt-20 md:px-8">
        <h2 className="font-display text-3xl text-cream md:text-4xl">{t("shop_by")}</h2>
        <div className={`mt-8 grid gap-4 ${tiles.length >= 4 ? "md:grid-cols-2 lg:grid-cols-[1.3fr_1fr_1fr_1fr]" : tiles.length === 3 ? "md:grid-cols-[1.4fr_1fr_1fr]" : tiles.length === 2 ? "md:grid-cols-2" : ""}`}>
          {tiles.map((c, i) => {
            const soon = c.id !== "vip" && isSoon(c.id);
            const cls = `group relative overflow-hidden rounded-2xl bg-blush ${i === 0 ? "md:row-span-1 md:min-h-[460px]" : "md:min-h-[460px]"} min-h-[300px] ${soon ? "cursor-default opacity-70" : ""}`;
            const body = (
              <>
                <img src={c.image} alt="" loading="lazy" width={900} height={900} className={`absolute inset-0 h-full w-full object-cover transition duration-700 ${soon ? "grayscale" : "group-hover:scale-[1.04]"}`} />
                {soon ? <span className="absolute start-5 top-5 rounded-full bg-gold px-4 py-1.5 text-sm font-semibold text-ground">{t("coming_soon")}</span> : null}
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-ground/90 via-ground/50 to-transparent p-6 pt-24">
                  <p className="font-display text-3xl text-cream">{pick(lang, c.ar, c.en)}</p>
                  <p className="mt-1 text-sm text-cream/75">{pick(lang, c.sub_ar, c.sub_en)}</p>
                </div>
              </>
            );
            if (soon) return <div key={c.id} className={cls} aria-label={`${pick(lang, c.ar, c.en)}: ${t("coming_soon")}`}>{body}</div>;
            if (c.id === "vip") return <Link key={c.id} to="/vip-gifts" className={cls}>{body}</Link>;
            return <Link key={c.id} to="/c/$category" params={{ category: c.id as CategoryId }} className={cls}>{body}</Link>;
          })}
        </div>
      </section>

      {/* Featured rail */}
      <section className="mx-auto max-w-7xl px-4 pt-24 md:px-8">
        <div className="flex items-end justify-between gap-4">
          <h2 className="font-display text-3xl text-cream md:text-4xl">{t("featured")}</h2>
          <div className="flex items-center gap-2">
            <RailArrow dir={-1} onClick={() => scrollRail(-1)} />
            <RailArrow dir={1} onClick={() => scrollRail(1)} />
            <Link to="/shop" className="ms-3 text-sm text-goldhi hover:underline">
              {t("view_all")}
            </Link>
          </div>
        </div>
        <div ref={rail} className="mt-8 flex snap-x gap-6 overflow-x-auto pb-4 [scrollbar-width:none]">
          {[...featured].sort((a, b) => Number(isSoon(a.category)) - Number(isSoon(b.category))).map((p) => (
            <div key={p.id} className="w-[72%] shrink-0 snap-start sm:w-[40%] lg:w-[23%]">
              <ProductCard p={p} />
            </div>
          ))}
        </div>
      </section>

      {/* Gift builder band */}
      <section className="mx-auto mt-24 max-w-7xl px-4 md:px-8">
        <div className="grid overflow-hidden rounded-3xl border border-gold/15 bg-navy md:grid-cols-2">
          <img src="/assets/brand/gift-tray.jpg?v=2" alt="" loading="lazy" width={1400} height={1050} className="h-full min-h-[320px] w-full object-cover" />
          <div className="p-8 md:p-14">
            <h2 className="font-display text-4xl leading-tight text-cream">{t("gift_title")}</h2>
            <p className="mt-4 max-w-[46ch] leading-relaxed text-muted">{t("gift_sub")}</p>
            <ol className="mt-8 space-y-5">
              {(
                [
                  ["step_tray", "step_tray_d"],
                  ["step_items", "step_items_d"],
                  ["step_card", "step_card_d"],
                  ["step_review", "step_review_d"],
                ] as const
              ).map(([k, d], i) => (
                <li key={k} className="flex gap-4">
                  <span className="font-display text-3xl leading-none text-gold">{i + 1}</span>
                  <div>
                    <p className="font-semibold text-cream">{t(k)}</p>
                    <p className="text-sm text-muted">{t(d)}</p>
                  </div>
                </li>
              ))}
            </ol>
            <GiftBlockCta label={t("gift_cta")} />
          </div>
        </div>
      </section>

      {/* Quiz band: full-bleed photo with oversized question */}
      <section className="relative isolate mt-24 overflow-hidden">
        <img src="/assets/brand/quiz.jpg" alt="" loading="lazy" width={1400} height={1050} className="absolute inset-0 -z-10 h-full w-full object-cover" />
        <div className="absolute inset-0 -z-10 bg-ground/70" />
        <div className="mx-auto flex max-w-7xl flex-col items-center px-4 py-28 text-center md:px-8">
          <h2 className="max-w-3xl font-display text-4xl leading-tight text-cream md:text-6xl">{t("quiz_title")}</h2>
          <p className="mt-5 max-w-[48ch] text-cream/80">{t("quiz_sub")}</p>
          <Link to="/quiz" className="mt-9 rounded-full border border-goldhi px-8 py-3 text-goldhi transition hover:bg-goldhi hover:text-ground active:scale-[0.98]">
            {t("quiz_cta")}
          </Link>
        </div>
      </section>

      {/* Film: the Suhail story */}
      <section className="mx-auto max-w-7xl px-4 pt-24 md:px-8">
        <div className="text-center">
          <p className="text-sm tracking-wide text-goldhi">{lang === "ar" ? "أفلام سهيل" : "Suhail films"}</p>
          <h2 className="mt-2 font-display text-3xl text-cream md:text-4xl">{lang === "ar" ? "من قمم الجبال إلى بيتك" : "From the mountain tops to your home"}</h2>
        </div>
        <div className="mt-8 grid gap-6 md:grid-cols-3">
          {FILMS.map((f) => (
            <StoryFilm key={f.src} lang={lang} film={f} />
          ))}
        </div>
      </section>

      {/* Story: offset editorial with the star numeral */}
      <section className="mx-auto max-w-7xl px-4 pt-24 md:px-8">
        <div className="grid items-center gap-10 md:grid-cols-[1fr_1.1fr]">
          <div className="relative">
            <img src="/assets/brand/story.jpg" alt="" loading="lazy" width={1400} height={1050} className="w-full rounded-3xl object-cover" />
            <img src="/assets/brand/jars.jpg?v=2" alt="" loading="lazy" width={1400} height={933} className="absolute -bottom-6 end-[-4%] hidden w-[40%] rounded-2xl border-4 border-ground object-cover md:block" />
          </div>
          <div className="md:ps-10">
            <img src="/assets/icons/star.png" alt="" width={160} height={160} className="h-14 w-14" />
            <h2 className="mt-4 font-display text-4xl leading-tight text-cream">{t("story_title")}</h2>
            <p className="mt-5 max-w-[56ch] text-lg leading-loose text-cream/80">{t("story_body")}</p>
            <Link to="/info/$page" params={{ page: "about" }} className="mt-7 inline-flex items-center gap-2 text-goldhi hover:gap-3">
              {t("story_cta")} <span aria-hidden>{lang === "ar" ? "←" : "→"}</span>
            </Link>
          </div>
        </div>
      </section>

      {/* Brand intro for search engines and new visitors */}
      <section className="mx-auto max-w-4xl px-4 pt-24 text-center md:px-8">
        <h2 className="font-display text-3xl text-cream md:text-4xl">{lang === "ar" ? "سهيل للعسل، عسل طبيعي يصلك في قطر" : "Suhail Honey, natural honey delivered in Qatar"}</h2>
        <p className="mx-auto mt-5 max-w-[70ch] leading-loose text-cream/75">
          {lang === "ar"
            ? "سهيل للعسل متجر عسل من سوق واقف الوكرة. نقدم عسل السدر والسمر واللبان والصرب والطوف، وعسل المشط العربي والصمغ العربي، وعسل مرار وصبر ومجرى والصال والكاليتوس، وعسل البقدونس والجرجير، مع تركيبات سهيل بالزعتر والزعفران، ومنتجات تجميل بالعسل وعلب هدايا تصممها بنفسك. نوصل إلى كل مناطق قطر ودول الخليج."
            : "Suhail Honey is a honey shop from Souq Waqif Al Wakrah. We offer sidr, samar, frankincense, sarb and tuf honey, Arabic comb honey and gum arabic honey, marar, aloe, majra, sal and eucalyptus honey, parsley and arugula honey, Suhail thyme and saffron blends, honey beauty products and gift boxes you design yourself. We deliver across Qatar and the GCC."}
        </p>
      </section>

      {/* Trust strip */}
      <section className="mx-auto max-w-7xl px-4 pt-28 md:px-8">
        <ul className="grid grid-cols-2 divide-gold/15 border-y border-gold/15 md:grid-cols-4 md:divide-x rtl:md:divide-x-reverse">
          {(
            [
              ["delivery", "trust_delivery", "trust_delivery_d"],
              ["cash", "trust_cod", "trust_cod_d"],
              ["returns", "trust_returns", "trust_returns_d"],
              ["gift", "trust_gift", "trust_gift_d"],
            ] as const
          ).map(([icon, k, d]) => (
            <li key={k} className="flex flex-col items-start gap-3 px-5 py-8">
              <img src={`/assets/icons/${icon}.png`} alt="" width={160} height={160} className="h-11 w-11" />
              <p className="font-semibold text-cream">{t(k)}</p>
              <p className="text-sm text-muted">{t(d)}</p>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}

function HeroShopLink({ label }: { label: string }) {
  const lang = useLang();
  return (
    <Link to="/c/$category" params={{ category: "honey" }} className="group inline-flex items-center gap-3 text-lg text-goldhi">
      <span className="border-b-2 border-gold pb-1 transition group-hover:border-goldhi">{label}</span>
      <span aria-hidden className="transition group-hover:translate-x-1 rtl:group-hover:-translate-x-1">
        {lang === "ar" ? "←" : "→"}
      </span>
    </Link>
  );
}

function GiftBlockCta({ label }: { label: string }) {
  return (
    <Link to="/gift" className="mt-10 inline-block rounded-xl bg-gold px-7 py-3.5 font-semibold text-ground shadow-[0_8px_30px_-10px_rgba(196,154,108,.7)] transition hover:bg-goldhi active:translate-y-[1px]">
      {label}
    </Link>
  );
}

function RailArrow({ dir, onClick }: { dir: 1 | -1; onClick: () => void }) {
  const lang = useLang();
  const glyph = (dir === 1) === (lang === "ar") ? "←" : "→";
  return (
    <button type="button" onClick={onClick} aria-label={dir === 1 ? (lang === "ar" ? "التالي" : "Next") : (lang === "ar" ? "السابق" : "Previous")} className="grid h-10 w-10 place-items-center rounded-full border border-gold/30 text-cream hover:border-goldhi hover:text-goldhi">
      {glyph}
    </button>
  );
}


type Film = { src: string; poster: string; ar: string; en: string; len_ar: string; len_en: string };
const FILMS: Film[] = [
  { src: "/assets/video/suhail-story.mp4", poster: "/assets/video/suhail-story.jpg?v=2", ar: "قصة سهيل", en: "The Suhail story", len_ar: "43 ثانية", len_en: "43 sec" },
  { src: "/assets/video/suhail-dhofar.mp4", poster: "/assets/video/suhail-dhofar.jpg?v=1", ar: "من جبال ظفار", en: "From the Dhofar mountains", len_ar: "46 ثانية", len_en: "46 sec" },
  { src: "/assets/video/suhail-bee-journey.mp4", poster: "/assets/video/suhail-bee-journey.jpg?v=1", ar: "رحلة نحلة", en: "A bee's journey", len_ar: "دقيقة و42 ثانية", len_en: "1 min 42 sec" },
];

function StoryFilm({ lang, film }: { lang: "ar" | "en"; film: Film }) {
  const ref = useRef<HTMLVideoElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const [playing, setPlaying] = useState(false);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, gx: 50, gy: 50, on: false });

  const onMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (playing || e.pointerType !== "mouse") return;
    if (typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const r = card.current?.getBoundingClientRect();
    if (!r) return;
    const x = (e.clientX - r.left) / r.width;
    const y = (e.clientY - r.top) / r.height;
    setTilt({ rx: (0.5 - y) * 10, ry: (x - 0.5) * 14, gx: x * 100, gy: y * 100, on: true });
  };
  const reset = () => setTilt({ rx: 0, ry: 0, gx: 50, gy: 50, on: false });
  // only one film plays at a time
  useEffect(() => {
    const other = (e: Event) => {
      if ((e as CustomEvent<string>).detail !== film.src && ref.current && !ref.current.paused) ref.current.pause();
    };
    window.addEventListener("suhail-film", other);
    return () => window.removeEventListener("suhail-film", other);
  }, [film.src]);
  const play = () => {
    window.dispatchEvent(new CustomEvent("suhail-film", { detail: film.src }));
    reset();
    setPlaying(true);
    void ref.current?.play();
  };

  return (
    <figure className="[perspective:1200px]">
      <div
        ref={card}
        onPointerMove={onMove}
        onPointerLeave={reset}
        style={{
          transform: playing ? "none" : `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg) scale(${tilt.on ? 1.02 : 1})`,
          transition: tilt.on ? "transform 80ms linear" : "transform 500ms cubic-bezier(.2,.8,.2,1)",
          transformStyle: "preserve-3d",
        }}
        className={`relative overflow-hidden rounded-3xl border border-gold/20 bg-black shadow-2xl will-change-transform ${tilt.on ? "shadow-[0_40px_80px_-20px_rgba(196,154,108,.35)]" : ""}`}
      >
        <video
          ref={ref}
          src={film.src}
          poster={film.poster}
          preload="none"
          playsInline
          controls={playing}
          onPlay={() => {
            setPlaying(true);
            window.dispatchEvent(new CustomEvent("suhail-film", { detail: film.src }));
          }}
          onEnded={() => setPlaying(false)}
          className="aspect-video w-full object-cover"
          style={{
            transform: !playing && tilt.on ? `scale(1.06) translate(${(tilt.gx - 50) * -0.12}%, ${(tilt.gy - 50) * -0.12}%)` : "none",
            transition: "transform 300ms ease-out",
          }}
        >
          <track kind="captions" />
        </video>
        {!playing ? (
          <button
            type="button"
            onClick={play}
            aria-label={lang === "ar" ? `تشغيل ${film.ar}` : `Play ${film.en}`}
            className="group absolute inset-0 grid cursor-pointer place-items-center bg-gradient-to-t from-ground/70 via-transparent to-transparent"
          >
            <span
              aria-hidden
              className="pointer-events-none absolute inset-0 transition-opacity duration-300"
              style={{
                opacity: tilt.on ? 1 : 0,
                background: `radial-gradient(circle at ${tilt.gx}% ${tilt.gy}%, rgba(227,192,142,.28), transparent 45%)`,
              }}
            />
            <span
              className="grid h-16 w-16 place-items-center rounded-full bg-gold/90 text-ground shadow-xl transition group-hover:scale-110 group-hover:bg-goldhi md:h-18 md:w-18"
              style={{ transform: `translateZ(60px) translate(${(tilt.gx - 50) * 0.08}px, ${(tilt.gy - 50) * 0.08}px)` }}
            >
              <svg viewBox="0 0 24 24" className="ms-1 h-7 w-7" fill="currentColor" aria-hidden><path d="M8 5.5v13l11-6.5z" /></svg>
            </span>
            <span className="absolute bottom-5 text-sm text-cream/90" style={{ transform: "translateZ(40px)" }}>
              {lang === "ar" ? `شاهد · ${film.len_ar}` : `Watch · ${film.len_en}`}
            </span>
          </button>
        ) : null}
      </div>
      <figcaption className="mt-3 text-center font-display text-lg text-cream">{lang === "ar" ? film.ar : film.en}</figcaption>
    </figure>
  );
}
