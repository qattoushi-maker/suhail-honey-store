import { useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { ProductCard, SearchIcon, inputCls } from "./store";
import { useT } from "../lib/i18n";
import type { Product } from "../lib/site";
import { useComingSoon } from "../lib/coming-soon";

export type ShopSearch = { q?: string; sort?: "featured" | "price_asc" | "price_desc" | "new" };

export function ShopGrid({ products, search, basePath }: { products: Product[]; search: ShopSearch; basePath: string }) {
  const t = useT();
  const navigate = useNavigate();
  const { isSoon } = useComingSoon();
  const [q, setQ] = useState(search.q ?? "");
  const go = (next: ShopSearch) =>
    void navigate({ to: basePath, search: { ...search, ...next } as never, replace: true });
  return (
    <div className="mx-auto max-w-7xl px-4 md:px-8">
      <div className="mt-8 flex flex-col gap-3 border-b border-gold/15 pb-6 md:flex-row md:items-center">
        <form
          className="relative flex-1"
          onSubmit={(e) => {
            e.preventDefault();
            go({ q: q || undefined });
          }}
        >
          <label htmlFor="shop-q" className="sr-only">{t("search")}</label>
          <input id="shop-q" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("search_ph")} className={`${inputCls} ps-11`} />
          <SearchIcon className="pointer-events-none absolute start-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-muted" />
        </form>
        <label className="flex items-center gap-2 text-sm text-muted">
          {t("sort")}
          <select
            value={search.sort ?? "featured"}
            onChange={(e) => go({ sort: e.target.value as ShopSearch["sort"] })}
            className="rounded-xl border border-gold/25 bg-navy px-3 py-3 text-cream focus:border-gold focus:outline-none"
          >
            <option value="featured">{t("sort_featured")}</option>
            <option value="price_asc">{t("sort_price_asc")}</option>
            <option value="price_desc">{t("sort_price_desc")}</option>
            <option value="new">{t("sort_new")}</option>
          </select>
        </label>
      </div>
      <p className="mt-6 text-sm text-muted">
        {products.length} {t("results")}
      </p>
      {products.length ? (
        <div className="mt-6 grid grid-cols-2 gap-x-5 gap-y-12 md:grid-cols-3 lg:grid-cols-4">
          {[...products].sort((a, b) => Number(isSoon(a.category)) - Number(isSoon(b.category))).map((p) => (
            <ProductCard key={p.id} p={p} />
          ))}
        </div>
      ) : (
        <div className="py-24 text-center">
          <img src="/assets/icons/comb.png" alt="" width={160} height={160} className="mx-auto h-16 w-16 opacity-80" />
          <p className="mt-4 text-cream">{t("no_results")}</p>
        </div>
      )}
    </div>
  );
}

export function validateShopSearch(s: Record<string, unknown>): ShopSearch {
  const sorts = ["featured", "price_asc", "price_desc", "new"] as const;
  return {
    q: typeof s.q === "string" && s.q ? s.q.slice(0, 80) : undefined,
    sort: sorts.includes(s.sort as never) ? (s.sort as ShopSearch["sort"]) : undefined,
  };
}
