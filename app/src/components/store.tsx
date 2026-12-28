import { Link, useRouter } from "@tanstack/react-router";
import { useComingSoon } from "../lib/coming-soon";
import { useEffect, useState, type ReactNode } from "react";
import BagIcon from "@material-symbols/svg-400/outlined/shopping_bag.svg?react";
import HeartIcon from "@material-symbols/svg-400/outlined/favorite.svg?react";
import HeartFill from "@material-symbols/svg-400/rounded/favorite-fill.svg?react";
import UserIcon from "@material-symbols/svg-400/outlined/person.svg?react";
import SearchIcon from "@material-symbols/svg-400/outlined/search.svg?react";
import MenuIcon from "@material-symbols/svg-400/outlined/menu.svg?react";
import CloseIcon from "@material-symbols/svg-400/outlined/close.svg?react";

import { useCart, useWishlist } from "../lib/cart";
import { useCurrency, useLang, useMoney, useT } from "../lib/i18n";
import { setCurrency, setLang, subscribe } from "../lib/store.functions";
import {
  CATEGORIES,
  TAGLINE_AR,
  TAGLINE_EN,
  inStock,
  minPrice,
  CURRENCIES,
  money,
  pick,
  type CurrencyCode,
  type Product,
  type PublicSettings,
} from "../lib/site";

export { BagIcon, HeartIcon, HeartFill, UserIcon, SearchIcon, MenuIcon, CloseIcon };

export function Logo({ className = "h-12" }: { className?: string }) {
  return <img src="/assets/brand/logo-gold.png" alt="سهيل Suhail" className={`${className} w-auto`} width={700} height={850} />;
}

function LangButton() {
  const t = useT();
  const lang = useLang();
  const router = useRouter();
  return (
    <button
      type="button"
      onClick={async () => {
        await setLang({ data: { lang: lang === "ar" ? "en" : "ar" } });
        const u = new URL(window.location.href);
        u.searchParams.delete("lang");
        window.location.replace(u.toString());
      }}
      className="rounded-full px-3 py-1.5 text-sm text-cream/80 transition hover:text-goldhi active:scale-[0.98]"
    >
      {t("lang_switch")}
    </button>
  );
}

const CUR_FLAGS: { code: CurrencyCode; flag: string }[] = [
  { code: "QAR", flag: "🇶🇦" },
  { code: "SAR", flag: "🇸🇦" },
  { code: "AED", flag: "🇦🇪" },
  { code: "KWD", flag: "🇰🇼" },
  { code: "BHD", flag: "🇧🇭" },
  { code: "OMR", flag: "🇴🇲" },
];

function CurrencyPicker({ full = false }: { full?: boolean }) {
  const cur = useCurrency();
  const lang = useLang();
  return (
    <label className={full ? "flex items-center gap-3 text-cream/80" : "relative"}>
      <span className={full ? "text-sm" : "sr-only"}>{lang === "ar" ? "العملة" : "Currency"}</span>
      <select
        value={cur}
        onChange={async (e) => {
          await setCurrency({ data: { currency: e.target.value as CurrencyCode } });
          window.location.reload();
        }}
        className="cursor-pointer rounded-full border border-gold/20 bg-transparent px-2 py-1 text-sm text-cream/85 hover:border-gold/50 focus:outline-none [&>option]:bg-navy"
      >
        {CUR_FLAGS.map((c) => (
          <option key={c.code} value={c.code}>
            {c.flag} {lang === "ar" ? CURRENCIES[c.code].ar : c.code}
          </option>
        ))}
      </select>
    </label>
  );
}

export function Header({ settings, inQatar = true }: { settings: PublicSettings | null; inQatar?: boolean }) {
  const t = useT();
  const lang = useLang();
  const { count } = useCart();
  const { ids } = useWishlist();
  const [open, setOpen] = useState(false);
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);
  const { live: liveNav } = useComingSoon();
  const navLabel: Record<string, string> = { honey: t("nav_honey"), beauty: t("nav_beauty"), special: t("nav_special") };
  const links: { to: string; label: string }[] = [
    ...liveNav.map((c) => ({ to: `/c/${c.id}`, label: navLabel[c.id] ?? c.ar })),
    { to: "/gift", label: t("nav_gift") },
    { to: "/vip-gifts", label: t("nav_vip") },
    { to: "/quiz", label: t("nav_quiz") },
    { to: "/blog", label: t("nav_blog") },
    { to: "/track", label: t("nav_track") },
    { to: "/special-request", label: t("nav_request") },
  ];
  const announcement = settings && inQatar ? pick(lang, settings.announcement_ar, settings.announcement_en) : "";
  return (
    <>
    <header className="sticky top-0 z-40 border-b border-gold/15 bg-ground/95 backdrop-blur">
      {announcement ? (
        <div className="bg-gold px-4 py-1.5 text-center text-xs font-medium text-ground">{announcement}</div>
      ) : null}
      <div className="mx-auto flex h-[72px] max-w-7xl items-center gap-4 px-4 md:px-8">
        <button type="button" aria-label={t("menu")} onClick={() => setOpen(true)} className="text-cream lg:hidden">
          <MenuIcon className="h-6 w-6" />
        </button>
        <Link to="/" className="shrink-0" aria-label="Suhail">
          <Logo className="h-12" />
        </Link>
        <nav className="hidden flex-1 items-center justify-center gap-6 lg:flex">
          {links.map((l) => (
            <Link
              key={l.to}
              to={l.to}
              className="text-[15px] text-cream/80 transition hover:text-goldhi"
              activeProps={{ className: "text-goldhi" }}
            >
              {l.label}
            </Link>
          ))}
        </nav>
        <div className="ms-auto flex items-center gap-1 lg:ms-0">
          <Link to="/shop" aria-label={t("search")} className="rounded-full p-2 text-cream/85 hover:text-goldhi">
            <SearchIcon className="h-6 w-6" />
          </Link>
          <Link to="/wishlist" aria-label={t("wishlist")} className="relative rounded-full p-2 text-cream/85 hover:text-goldhi">
            <HeartIcon className="h-6 w-6" />
            {ids.length ? <span className="absolute end-0.5 top-0.5 h-2 w-2 rounded-full bg-gold" /> : null}
          </Link>
          <Link to="/account" aria-label={t("account")} className="hidden rounded-full p-2 text-cream/85 hover:text-goldhi sm:block">
            <UserIcon className="h-6 w-6" />
          </Link>
          <span className="hidden sm:block">
            <CurrencyPicker />
          </span>
          <span className="hidden sm:block">
            <LangButton />
          </span>
          <Link to="/cart" aria-label={t("cart")} className="relative flex items-center gap-2 rounded-full border border-gold/40 px-3 py-1.5 text-cream hover:border-goldhi">
            <BagIcon className="h-5 w-5" />
            <span className="text-sm tabular-nums">{count}</span>
          </Link>
        </div>
      </div>
    </header>
      {open ? (
        <div className="fixed inset-0 z-[70] overflow-y-auto bg-ground p-6 lg:hidden" role="dialog" aria-modal="true">
          <div className="flex items-center justify-between">
            <Logo className="h-12" />
            <button type="button" aria-label={t("close")} onClick={() => setOpen(false)} className="text-cream">
              <CloseIcon className="h-7 w-7" />
            </button>
          </div>
          <nav className="mt-10 flex flex-col gap-5">
            {[...links, { to: "/account", label: t("account") }, { to: "/contact", label: t("nav_contact") }].map((l) => (
              <Link key={l.to} to={l.to} onClick={() => setOpen(false)} className="font-display text-2xl text-cream">
                {l.label}
              </Link>
            ))}
          </nav>
          <div className="mt-10 flex flex-wrap items-center gap-5">
            <LangButton />
            <CurrencyPicker full />
          </div>
        </div>
      ) : null}
    </>
  );
}

export function Toast() {
  const { flash } = useCart();
  const t = useT();
  const lang = useLang();
  if (!flash) return null;
  const label = flash === "gift" ? t("gift_added") : `${t("added")}: ${pick(lang, flash.split("|")[0], flash.split("|")[1])}`;
  return (
    <div className="fixed inset-x-4 bottom-6 z-50 flex justify-center" role="status">
      <Link to="/cart" className="flex items-center gap-3 rounded-2xl border border-gold/40 bg-surface px-5 py-3 text-sm text-cream shadow-2xl">
        <BagIcon className="h-5 w-5 text-gold" />
        {label}
      </Link>
    </div>
  );
}

function Newsletter() {
  const t = useT();
  const [email, setEmail] = useState("");
  const [done, setDone] = useState(false);
  const [err, setErr] = useState(false);
  return (
    <form
      className="mt-4 flex max-w-sm gap-2"
      onSubmit={async (e) => {
        e.preventDefault();
        setErr(false);
        try {
          await subscribe({ data: { email } });
          setDone(true);
        } catch {
          setErr(true);
        }
      }}
    >
      {done ? (
        <p className="text-sm text-goldhi">{t("subscribed")}</p>
      ) : (
        <>
          <label className="sr-only" htmlFor="nl-email">
            {t("email")}
          </label>
          <input
            id="nl-email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder={t("email")}
            className="min-w-0 flex-1 rounded-xl border border-gold/25 bg-navy px-4 py-2.5 text-sm text-cream placeholder:text-muted focus:border-gold focus:outline-none"
          />
          <button type="submit" className="rounded-xl bg-cream px-4 py-2.5 text-sm font-semibold text-ground transition hover:bg-goldhi active:translate-y-[1px]">
            {t("subscribe")}
          </button>
        </>
      )}
      {err ? <p className="text-sm text-red-300">{t("error_generic")}</p> : null}
    </form>
  );
}

export function Footer({ settings }: { settings: PublicSettings | null }) {
  const t = useT();
  const lang = useLang();
  const { live: liveCats } = useComingSoon();
  return (
    <footer className="mt-24 border-t border-gold/15 bg-navy">
      <div className="mx-auto grid max-w-7xl gap-12 px-4 py-16 md:grid-cols-[1.3fr_1fr_1fr_1fr] md:px-8">
        <div>
          <Logo className="h-20" />
          <p className="mt-5 font-display text-xl text-goldhi">{pick(lang, TAGLINE_AR, TAGLINE_EN)}</p>
          <p className="mt-6 text-sm font-semibold text-cream">{t("newsletter")}</p>
          <p className="mt-1 text-sm text-muted">{t("newsletter_d")}</p>
          <Newsletter />
        </div>
        <div>
          <p className="text-sm font-semibold text-gold">{t("footer_store")}</p>
          <ul className="mt-4 space-y-2.5 text-sm text-cream/80">
            {liveCats.map((c) => (
              <li key={c.id}>
                <Link to="/c/$category" params={{ category: c.id }} className="hover:text-goldhi">
                  {pick(lang, c.ar, c.en)}
                </Link>
              </li>
            ))}
            <li><Link to="/gift" className="hover:text-goldhi">{t("nav_gift")}</Link></li>
            <li><Link to="/vip-gifts" className="hover:text-goldhi">{t("nav_vip")}</Link></li>
            <li><Link to="/corporate-gifts" className="hover:text-goldhi">{t("nav_corporate")}</Link></li>
            <li><Link to="/quiz" className="hover:text-goldhi">{t("nav_quiz")}</Link></li>
            <li><Link to="/blog" className="hover:text-goldhi">{t("nav_blog")}</Link></li>
            <li><Link to="/contact" className="hover:text-goldhi">{t("nav_contact")}</Link></li>
          </ul>
        </div>
        <div>
          <p className="text-sm font-semibold text-gold">{t("footer_info")}</p>
          <ul className="mt-4 space-y-2.5 text-sm text-cream/80">
            {(["about", "delivery", "returns", "payments", "faq", "privacy", "terms"] as const).map((p) => (
              <li key={p}>
                <Link to="/info/$page" params={{ page: p }} className="hover:text-goldhi">
                  {t(p)}
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <p className="text-sm font-semibold text-gold">{t("footer_account")}</p>
          <ul className="mt-4 space-y-2.5 text-sm text-cream/80">
            <li><Link to="/account" className="hover:text-goldhi">{t("account")}</Link></li>
            <li><Link to="/wishlist" className="hover:text-goldhi">{t("wishlist")}</Link></li>
            <li><Link to="/track" className="hover:text-goldhi">{t("nav_track")}</Link></li>
          </ul>
          {settings ? (
            <div className="mt-8 space-y-1.5 text-sm text-muted">
              <p>{pick(lang, settings.address_ar, settings.address_en)}</p>
              <p>{pick(lang, settings.hours_ar, settings.hours_en)}</p>
              {settings.email ? <p dir="ltr" className="text-start">{settings.email}</p> : null}
            </div>
          ) : null}
        </div>
      </div>
      <div className="border-t border-gold/10 py-5 text-center text-xs text-muted">
        © {new Date().getFullYear()} {pick(lang, "سهيل للعسل", "Suhail Honey")}. {t("rights")}
      </div>
    </footer>
  );
}

export function WishButton({ productId, className = "" }: { productId: number; className?: string }) {
  const { has, toggle } = useWishlist();
  const t = useT();
  const on = has(productId);
  return (
    <button
      type="button"
      aria-pressed={on}
      aria-label={on ? t("saved") : t("save")}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        toggle(productId);
      }}
      className={`grid h-10 w-10 place-items-center rounded-full bg-ground/70 text-cream backdrop-blur transition hover:text-goldhi active:scale-95 ${className}`}
    >
      {on ? <HeartFill className="h-5 w-5 text-gold" /> : <HeartIcon className="h-5 w-5" />}
    </button>
  );
}

export function ProductCard({ p }: { p: Product }) {
  const lang = useLang();
  const fmt = useMoney();
  const t = useT();
  const { addItem } = useCart();
  const { isSoon } = useComingSoon();
  const soon = isSoon(p.category);
  const available = inStock(p) && !soon;
  const first = p.variants.find((v) => v.stock > 0) ?? p.variants[0];
  return (
    <article className={`group flex flex-col ${soon ? "opacity-60" : ""}`}>
      <Link to="/p/$slug" params={{ slug: p.slug }} className="relative block overflow-hidden rounded-2xl bg-blush">
        <img
          src={p.image}
          alt={pick(lang, p.name_ar, p.name_en)}
          loading="lazy"
          width={900}
          height={900}
          className={`aspect-square w-full object-cover transition duration-700 ${soon ? "grayscale" : "group-hover:scale-[1.04]"}`}
        />
        <WishButton productId={p.id} className="absolute end-3 top-3" />
        {soon ? (
          <span className="absolute start-3 top-3 rounded-full bg-gold px-3 py-1 text-xs font-semibold text-ground">{t("coming_soon")}</span>
        ) : !available ? (
          <span className="absolute start-3 top-3 rounded-full bg-ground px-3 py-1 text-xs text-cream">{t("sold_out")}</span>
        ) : null}
      </Link>
      <div className="mt-4 flex flex-1 flex-col">
        <Link to="/p/$slug" params={{ slug: p.slug }} className="font-display text-xl leading-snug text-cream hover:text-goldhi">
          {pick(lang, p.name_ar, p.name_en)}
        </Link>
        <p className="mt-1 text-sm text-muted">
          {p.variants.length > 1 ? `${t("from")} ` : ""}
          <span className="text-goldhi">{fmt(minPrice(p))}</span>
        </p>
        <button
          type="button"
          disabled={!available || !first}
          onClick={() => first && addItem(p, first)}
          className="mt-3 self-start border-b border-gold/50 pb-0.5 text-sm text-cream transition hover:border-goldhi hover:text-goldhi disabled:opacity-40"
        >
          {soon ? t("coming_soon") : available ? t("add") : t("sold_out")}
        </button>
      </div>
    </article>
  );
}

export function PageTitle({ title, sub }: { title: string; sub?: string }) {
  return (
    <div className="mx-auto max-w-7xl px-4 pt-14 md:px-8">
      <h1 className="font-display text-4xl leading-tight text-cream md:text-5xl">{title}</h1>
      {sub ? <p className="mt-3 max-w-[60ch] text-base leading-relaxed text-muted">{sub}</p> : null}
    </div>
  );
}

export function Field({ label, htmlFor, error, children }: { label: string; htmlFor: string; error?: string; children: ReactNode }) {
  return (
    <div>
      <label htmlFor={htmlFor} className="mb-1.5 block text-sm text-cream/90">
        {label}
      </label>
      {children}
      {error ? <p className="mt-1 text-sm text-red-300">{error}</p> : null}
    </div>
  );
}

export const inputCls =
  "w-full rounded-xl border border-gold/25 bg-navy px-4 py-3 text-cream placeholder:text-muted/80 focus:border-gold focus:outline-none";

export const DIAL_CODES: { code: string; flag: string; ar: string; en: string }[] = [
  { code: "+974", flag: "🇶🇦", ar: "قطر", en: "Qatar" },
  { code: "+966", flag: "🇸🇦", ar: "السعودية", en: "Saudi Arabia" },
  { code: "+971", flag: "🇦🇪", ar: "الإمارات", en: "UAE" },
  { code: "+965", flag: "🇰🇼", ar: "الكويت", en: "Kuwait" },
  { code: "+973", flag: "🇧🇭", ar: "البحرين", en: "Bahrain" },
  { code: "+968", flag: "🇴🇲", ar: "عُمان", en: "Oman" },
];

/** Splits a stored phone like "+966 5xxxxxxx" into its dial code and local number. */
export function splitPhone(p: string, fallback = "+974"): { code: string; local: string } {
  const v = (p || "").trim();
  if (v.startsWith("+")) {
    const hit = [...DIAL_CODES].sort((a, b) => b.code.length - a.code.length).find((d) => v.replace(/\s/g, "").startsWith(d.code));
    if (hit) return { code: hit.code, local: v.replace(/\s/g, "").slice(hit.code.length) };
  }
  return { code: fallback, local: v };
}

export function PhoneInput({
  id,
  code,
  local,
  onCode,
  onLocal,
  lang,
}: {
  id: string;
  code: string;
  local: string;
  onCode: (c: string) => void;
  onLocal: (l: string) => void;
  lang: "ar" | "en";
}) {
  return (
    <div dir="ltr" className="flex gap-2">
      <label htmlFor={`${id}-code`} className="sr-only">{lang === "ar" ? "رمز الدولة" : "Country code"}</label>
      <select
        id={`${id}-code`}
        value={code}
        onChange={(e) => onCode(e.target.value)}
        title={DIAL_CODES.find((d) => d.code === code)?.[lang] ?? ""}
        style={{ width: "6.5rem", flex: "0 0 6.5rem" }}
        className="rounded-xl border border-gold/25 bg-navy px-2 py-3 text-cream focus:border-gold focus:outline-none"
      >
        {DIAL_CODES.map((d) => (
          <option key={d.code} value={d.code} aria-label={lang === "ar" ? d.ar : d.en}>
            {d.flag} {d.code}
          </option>
        ))}
      </select>
      <input
        id={id}
        type="tel"
        inputMode="tel"
        autoComplete="tel-national"
        value={local}
        onChange={(e) => onLocal(e.target.value.replace(/[^\d\s]/g, ""))}
        placeholder={code === "+974" ? "5555 5555" : code === "+966" ? "5x xxx xxxx" : ""}
        style={{ flex: "1 1 auto", minWidth: 0 }}
        className="rounded-xl border border-gold/25 bg-navy px-4 py-3 text-cream placeholder:text-muted/80 focus:border-gold focus:outline-none"
      />
    </div>
  );
}
