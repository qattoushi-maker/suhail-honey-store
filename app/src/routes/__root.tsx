import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  HeadContent,
  Link,
  Outlet,
  Scripts,
  createRootRouteWithContext,
  useRouter,
  useRouterState,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";

import appCss from "../styles.css?url";
import appMetaJson from "../app-meta.json";
import { reportHiggsfieldError } from "../lib/higgsfield-error-reporting";
import { CartProvider, WishlistProvider } from "../lib/cart";
import { LangProvider, useT } from "../lib/i18n";
import { getLang, getPublicSettings, getVisitor } from "../lib/store.functions";
import { installAnalytics, trackPageView } from "../lib/track";
import { SITE_URL, type Lang, type PublicSettings } from "../lib/site";
import { Footer, Header, Toast } from "../components/store";
import { setLang } from "../lib/store.functions";
import { WelcomeOffer } from "../components/welcome";
import { ComingSoonProvider } from "../lib/coming-soon";

declare const __HF_DESIGN_INSPECTOR__: boolean;

type AppMeta = {
  og_title?: string | null;
  og_description?: string | null;
  og_image_url?: string | null;
  favicon_url?: string | null;
  og_video_url?: string | null;
};
const appMeta = appMetaJson as AppMeta;

const TITLE = "سهيل للعسل | عسل سدر وسمر طبيعي في قطر | Suhail Honey";
const DESCRIPTION =
  "سهيل للعسل (Suhail Honey): عسل عماني وخليجي طبيعي، عسل السدر والسمر واللبان، منتجات تجميل بالعسل وعلب هدايا. توصيل لكل قطر والدفع عند الاستلام.";
const OG_IMAGE = "/assets/brand/og-dhofar.jpg";
const TITLE_EN = "Suhail Honey | Natural Sidr & Samar Honey in Qatar | سهيل للعسل";
const DESCRIPTION_EN =
  "Suhail Honey (سهيل للعسل): pure Omani and Gulf honey, Sidr, Samar and frankincense honey, honey beauty and gift trays. Delivery across Qatar, cash on delivery.";
// Google Search Console verification codes (add more if needed)
const GOOGLE_VERIFY: string[] = [];
const PHONE = "+974-5543-0613";
const SITE_LD = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebSite",
      "@id": `${SITE_URL}/#website`,
      url: `${SITE_URL}/`,
      name: "سهيل للعسل",
      alternateName: ["Suhail Honey", "Suhail", "سهيل", "Suhail Honeys", "suhailhoneys.com"],
      inLanguage: ["ar", "en"],
      publisher: { "@id": `${SITE_URL}/#org` },
      potentialAction: {
        "@type": "SearchAction",
        target: { "@type": "EntryPoint", urlTemplate: `${SITE_URL}/shop?q={search_term_string}` },
        "query-input": "required name=search_term_string",
      },
    },
    {
      "@type": "Organization",
      "@id": `${SITE_URL}/#org`,
      name: "Suhail Honey",
      alternateName: ["سهيل للعسل", "سهيل", "Suhail"],
      url: `${SITE_URL}/`,
      logo: { "@type": "ImageObject", url: `${SITE_URL}/assets/brand/logo-gold.png` },
      email: "info@suhailhoneys.com",
      telephone: PHONE,
      contactPoint: [{ "@type": "ContactPoint", telephone: PHONE, contactType: "customer service", areaServed: "QA", availableLanguage: ["ar", "en"] }],
    },
    {
      "@type": ["Store", "LocalBusiness"],
      "@id": `${SITE_URL}/#store`,
      name: "سهيل للعسل | Suhail Honey",
      url: `${SITE_URL}/`,
      image: `${SITE_URL}${OG_IMAGE}`,
      logo: `${SITE_URL}/assets/brand/logo-gold.png`,
      telephone: PHONE,
      email: "info@suhailhoneys.com",
      priceRange: "QAR 25 - QAR 600",
      currenciesAccepted: "QAR",
      paymentAccepted: "Cash on delivery",
      areaServed: { "@type": "Country", name: "Qatar" },
      address: { "@type": "PostalAddress", streetAddress: "Souq Waqif", addressLocality: "Al Wakrah", addressCountry: "QA" },
      openingHoursSpecification: [
        { "@type": "OpeningHoursSpecification", dayOfWeek: ["Saturday", "Sunday", "Monday", "Tuesday", "Wednesday", "Thursday"], opens: "09:00", closes: "21:00" },
      ],
      parentOrganization: { "@id": `${SITE_URL}/#org` },
    },
  ],
};

let visitorCache: Awaited<ReturnType<typeof getVisitor>> | null = null;

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  beforeLoad: async ({ location }) => {
    const q = (location.search as Record<string, unknown> | undefined)?.lang;
    const visitor =
      typeof window !== "undefined" && visitorCache
        ? visitorCache
        : await getVisitor().catch(() => ({ currency: "QAR" as const, country: "" }));
    if (typeof window !== "undefined") visitorCache = visitor;
    if (q === "en" || q === "ar") return { lang: q as Lang, visitor };
    let lang: Lang = "ar";
    try {
      lang = await getLang();
    } catch {
      lang = "ar";
    }
    return { lang, visitor };
  },
  loader: async () => {
    let settings: PublicSettings | null = null;
    try {
      settings = await getPublicSettings();
    } catch {
      settings = null;
    }
    return { settings };
  },
  head: ({ match }) => {
    const lang = ((match as { context?: { lang?: Lang } }).context?.lang ?? "ar") as Lang;
    const title = lang === "en" ? TITLE_EN : TITLE;
    const desc = lang === "en" ? DESCRIPTION_EN : DESCRIPTION;
    return {
      meta: [
        { charSet: "utf-8" },
        { name: "viewport", content: "width=device-width, initial-scale=1" },
        { title },
        { name: "description", content: desc },
        { name: "theme-color", content: "#0B1B36" },
        { name: "application-name", content: "سهيل للعسل" },
        { name: "apple-mobile-web-app-title", content: "سهيل" },
        { name: "robots", content: "index, follow, max-image-preview:large" },
        ...GOOGLE_VERIFY.map((c) => ({ name: "google-site-verification", content: c })),
        { property: "og:site_name", content: "سهيل للعسل | Suhail Honey" },
        { property: "og:title", content: title },
        { property: "og:description", content: desc },
        { property: "og:type", content: "website" },
        { property: "og:locale", content: lang === "en" ? "en_US" : "ar_QA" },
        { property: "og:locale:alternate", content: lang === "en" ? "ar_QA" : "en_US" },
        { property: "og:image", content: `${SITE_URL}${OG_IMAGE}` },
        { property: "og:image:width", content: "1200" },
        { property: "og:image:height", content: "630" },
        { name: "twitter:card", content: "summary_large_image" },
        { name: "twitter:title", content: title },
        { name: "twitter:description", content: desc },
        { name: "twitter:image", content: `${SITE_URL}${OG_IMAGE}` },
      ],
      links: [
        { rel: "preconnect", href: "https://fonts.googleapis.com" },
        { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
        {
          rel: "stylesheet",
          href: "https://fonts.googleapis.com/css2?family=Amiri:wght@400;700&family=IBM+Plex+Sans+Arabic:wght@400;500;600&display=swap",
        },
        { rel: "stylesheet", href: appCss },
        { rel: "icon", href: "/favicon.ico", sizes: "48x48" },
        { rel: "icon", type: "image/png", sizes: "32x32", href: "/favicon-32.png" },
        { rel: "apple-touch-icon", href: "/apple-touch-icon.png" },
        { rel: "manifest", href: "/site.webmanifest" },
      ],
      scripts: [{ type: "application/ld+json", children: JSON.stringify(SITE_LD) }],
    };
  },
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  const { lang } = Route.useRouteContext();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const clean = pathname === "/" ? "/" : pathname.replace(/\/+$/, "");
  const arUrl = `${SITE_URL}${clean}`;
  const enUrl = `${arUrl}?lang=en`;
  return (
    <html lang={lang} dir={lang === "ar" ? "rtl" : "ltr"} style={{ colorScheme: "dark" }}>
      <head>
        <HeadContent />
        <link rel="canonical" href={lang === "en" ? enUrl : arUrl} />
        <link rel="alternate" hrefLang="ar" href={arUrl} />
        <link rel="alternate" hrefLang="en" href={enUrl} />
        <link rel="alternate" hrefLang="x-default" href={arUrl} />
        <meta property="og:url" content={lang === "en" ? enUrl : arUrl} />
      </head>
      <body className="min-h-dvh bg-ground font-body text-cream antialiased">
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient, lang, visitor } = Route.useRouteContext();
  const { settings } = Route.useLoaderData();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const isAdmin = pathname.startsWith("/admin");

  useEffect(() => {
    if (typeof window !== "undefined" && !window.location.hash) window.scrollTo(0, 0);
  }, [pathname]);

  // Google Analytics / Meta Pixel, only when ids are saved in admin Settings, never on admin pages
  const ga4 = settings?.analytics?.ga4 ?? "";
  const pixel = settings?.analytics?.metaPixel ?? "";
  useEffect(() => {
    if (isAdmin || (!ga4 && !pixel)) return;
    installAnalytics(ga4, pixel);
    trackPageView(pathname);
  }, [pathname, isAdmin, ga4, pixel]);

  useEffect(() => {
    const q = new URL(window.location.href).searchParams.get("lang");
    if ((q === "en" || q === "ar") && !document.cookie.includes(`lang=${q}`)) void setLang({ data: { lang: q } });
  }, []);

  useEffect(() => {
    if (!__HF_DESIGN_INSPECTOR__) return;
    void import("../module/design-inspector/runtime")
      .then(({ installHiggsfieldDesignInspector }) => installHiggsfieldDesignInspector())
      .catch((error) => {
        reportHiggsfieldError(error instanceof Error ? error : new Error("Failed to load design inspector"), {
          boundary: "higgsfield_design_inspector_import",
        });
      });
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <LangProvider lang={lang} currency={visitor.currency}>
        <ComingSoonProvider list={settings?.comingSoon}>
        <CartProvider>
          <WishlistProvider>
            {isAdmin ? null : <Header settings={settings} inQatar={visitor.country ? visitor.country === "QA" : visitor.currency === "QAR"} />}
            <main id="main">
              <Outlet />
            </main>
            {isAdmin ? null : <Footer settings={settings} />}
            {isAdmin ? null : <Toast />}
            {isAdmin ? null : <WelcomeOffer />}
          </WishlistProvider>
        </CartProvider>
        </ComingSoonProvider>
      </LangProvider>
    </QueryClientProvider>
  );
}

function NotFoundComponent() {
  const t = useT();
  return (
    <div className="mx-auto flex min-h-[60dvh] max-w-xl flex-col items-center justify-center px-6 text-center">
      <img src="/assets/icons/star.png" alt="" width={96} height={96} className="h-20 w-20" />
      <h1 className="mt-6 font-display text-4xl text-cream">{t("page_not_found")}</h1>
      <Link to="/" className="mt-6 border-b border-gold pb-0.5 text-goldhi">
        {t("go_home")}
      </Link>
    </div>
  );
}

function ErrorComponent({ error, reset }: { error: Error; reset: () => void }) {
  const router = useRouter();
  useEffect(() => {
    console.error(error);
    reportHiggsfieldError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);
  return (
    <div className="flex min-h-dvh items-center justify-center bg-ground px-4 text-cream">
      <div className="max-w-md text-center">
        <h1 className="font-display text-3xl">حدث خطأ | Something went wrong</h1>
        <div className="mt-6 flex justify-center gap-3">
          <button
            type="button"
            onClick={() => {
              void router.invalidate();
              reset();
            }}
            className="rounded-xl bg-gold px-5 py-2.5 font-semibold text-ground"
          >
            حاول مجددا | Try again
          </button>
          <a href="/" className="rounded-xl border border-gold/40 px-5 py-2.5">
            الرئيسية | Home
          </a>
        </div>
      </div>
    </div>
  );
}
