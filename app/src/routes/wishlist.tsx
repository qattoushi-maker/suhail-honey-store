import { Link, createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { PageTitle, ProductCard } from "../components/store";
import { useWishlist } from "../lib/cart";
import { useT } from "../lib/i18n";
import { productsByIds } from "../lib/store.functions";
import type { Product } from "../lib/site";

export const Route = createFileRoute("/wishlist")({
  head: () => ({ meta: [{ title: "المفضلة | Wishlist | Suhail" }, { name: "robots", content: "noindex" }] }),
  component: Wishlist,
});

function Wishlist() {
  const t = useT();
  const { ids, signedIn } = useWishlist();
  const [items, setItems] = useState<Product[] | null>(null);
  const key = ids.join(",");
  useEffect(() => {
    let live = true;
    void productsByIds({ data: { ids } }).then((r) => live && setItems(r)).catch(() => live && setItems([]));
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return (
    <>
      <PageTitle title={t("wishlist")} sub={signedIn ? undefined : t("wish_guest")} />
      <div className="mx-auto max-w-7xl px-4 md:px-8">
        {items === null ? (
          <div className="mt-10 grid grid-cols-2 gap-5 md:grid-cols-4">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="aspect-square animate-pulse rounded-2xl bg-surface" />
            ))}
          </div>
        ) : items.length ? (
          <div className="mt-10 grid grid-cols-2 gap-x-5 gap-y-12 md:grid-cols-4">
            {items.map((p) => (
              <ProductCard key={p.id} p={p} />
            ))}
          </div>
        ) : (
          <div className="py-24 text-center">
            <p className="font-display text-3xl text-cream">{t("wish_empty")}</p>
            <p className="mt-2 text-muted">{t("wish_empty_d")}</p>
            <Link to="/shop" className="mt-6 inline-block border-b border-gold pb-0.5 text-goldhi">{t("continue_shopping")}</Link>
          </div>
        )}
        {!signedIn ? (
          <Link to="/account" className="mt-10 inline-block text-sm text-goldhi underline underline-offset-4">
            {t("login")}
          </Link>
        ) : null}
      </div>
    </>
  );
}
