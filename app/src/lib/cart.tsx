import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { mergeWishlist, setWishlist, wishlistIds } from "./store.functions";
import type { Product, TrayId, Variant } from "./site";
import { track } from "./track";

export type CartItemLine = {
  key: string;
  kind: "item";
  variantId: number;
  productId: number;
  slug: string;
  name_ar: string;
  name_en: string;
  label_ar: string;
  label_en: string;
  price: number;
  image: string;
  qty: number;
};
export type GiftPiece = {
  variantId: number;
  productId: number;
  name_ar: string;
  name_en: string;
  label_ar: string;
  label_en: string;
  price: number;
  image: string;
};
export type CartGiftLine = {
  key: string;
  kind: "gift";
  tray: TrayId;
  trayPrice: number;
  items: GiftPiece[];
  message: string;
  /** VVIP only: a link, or our uploaded media URL, for the screen in the lid */
  screen?: string;
  qty: number;
};
export type CartLine = CartItemLine | CartGiftLine;

export function lineUnitPrice(l: CartLine): number {
  return l.kind === "item" ? l.price : l.trayPrice + l.items.reduce((s, i) => s + i.price, 0);
}

export function toOrderLines(lines: CartLine[]) {
  return lines.map((l) =>
    l.kind === "item"
      ? { kind: "item" as const, variantId: l.variantId, qty: l.qty }
      : { kind: "gift" as const, tray: l.tray, variantIds: l.items.map((i) => i.variantId), message: l.message, screen: l.screen ?? "", qty: l.qty },
  );
}

type CartCtx = {
  lines: CartLine[];
  count: number;
  subtotal: number;
  ready: boolean;
  addItem: (p: Product, v: Variant, qty?: number) => void;
  addGift: (g: Omit<CartGiftLine, "key" | "kind" | "qty">) => void;
  setQty: (key: string, qty: number) => void;
  remove: (key: string) => void;
  clear: () => void;
  flash: string;
};

const Ctx = createContext<CartCtx | null>(null);
const KEY = "suhail_cart_v1";

function readStore<T>(k: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(k);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}
function writeStore(k: string, v: unknown) {
  try {
    window.localStorage.setItem(k, JSON.stringify(v));
  } catch {
    /* storage unavailable */
  }
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [lines, setLines] = useState<CartLine[]>([]);
  const [ready, setReady] = useState(false);
  const [flash, setFlash] = useState("");

  useEffect(() => {
    setLines(readStore<CartLine[]>(KEY, []));
    setReady(true);
  }, []);
  useEffect(() => {
    if (ready) writeStore(KEY, lines);
  }, [lines, ready]);
  useEffect(() => {
    if (!flash) return;
    const t = setTimeout(() => setFlash(""), 2200);
    return () => clearTimeout(t);
  }, [flash]);

  const addItem = useCallback((p: Product, v: Variant, qty = 1) => {
    track("add_to_cart", { value: v.price * qty, id: v.sku || `SUHAIL-${v.id}`, name: p.name_en || p.name_ar, qty });
    setLines((cur) => {
      const key = `v${v.id}`;
      const found = cur.find((l) => l.key === key);
      if (found) return cur.map((l) => (l.key === key ? { ...l, qty: Math.min(50, l.qty + qty) } : l));
      return [
        ...cur,
        {
          key,
          kind: "item",
          variantId: v.id,
          productId: p.id,
          slug: p.slug,
          name_ar: p.name_ar,
          name_en: p.name_en,
          label_ar: v.label_ar,
          label_en: v.label_en,
          price: v.price,
          image: p.image,
          qty,
        },
      ];
    });
    setFlash(p.name_ar + "|" + p.name_en);
  }, []);

  const addGift = useCallback((g: Omit<CartGiftLine, "key" | "kind" | "qty">) => {
    setLines((cur) => [...cur, { ...g, key: `g${crypto.randomUUID()}`, kind: "gift", qty: 1 }]);
    setFlash("gift");
  }, []);

  const setQty = useCallback((key: string, qty: number) => {
    setLines((cur) => cur.map((l) => (l.key === key ? { ...l, qty: Math.max(1, Math.min(50, qty)) } : l)));
  }, []);
  const remove = useCallback((key: string) => setLines((cur) => cur.filter((l) => l.key !== key)), []);
  const clear = useCallback(() => setLines([]), []);

  const value = useMemo<CartCtx>(() => {
    const count = lines.reduce((s, l) => s + l.qty, 0);
    const subtotal = lines.reduce((s, l) => s + lineUnitPrice(l) * l.qty, 0);
    return { lines, count, subtotal, ready, addItem, addGift, setQty, remove, clear, flash };
  }, [lines, ready, addItem, addGift, setQty, remove, clear, flash]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useCart(): CartCtx {
  const c = useContext(Ctx);
  if (!c) throw new Error("CartProvider missing");
  return c;
}

// ---------- wishlist ----------
type WishCtx = { ids: number[]; has: (id: number) => boolean; toggle: (id: number) => void; signedIn: boolean; reload: () => void };
const WCtx = createContext<WishCtx | null>(null);
const WKEY = "suhail_wish_v1";

export function WishlistProvider({ children }: { children: ReactNode }) {
  const [ids, setIds] = useState<number[]>([]);
  const [signedIn, setSignedIn] = useState(false);

  const load = useCallback(async () => {
    const local = readStore<number[]>(WKEY, []);
    try {
      const server = await wishlistIds();
      if (server) {
        if (local.length) {
          await mergeWishlist({ data: { ids: local } });
          writeStore(WKEY, []);
        }
        setSignedIn(true);
        setIds([...new Set([...server, ...local])]);
        return;
      }
    } catch {
      /* fall back to local */
    }
    setSignedIn(false);
    setIds(local);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const toggle = useCallback(
    (id: number) => {
      setIds((cur) => {
        const saved = !cur.includes(id);
        const next = saved ? [...cur, id] : cur.filter((x) => x !== id);
        if (signedIn) void setWishlist({ data: { productId: id, saved } });
        else writeStore(WKEY, next);
        return next;
      });
    },
    [signedIn],
  );

  const value = useMemo(() => ({ ids, has: (id: number) => ids.includes(id), toggle, signedIn, reload: () => void load() }), [ids, toggle, signedIn, load]);
  return <WCtx.Provider value={value}>{children}</WCtx.Provider>;
}

export function useWishlist(): WishCtx {
  const c = useContext(WCtx);
  if (!c) throw new Error("WishlistProvider missing");
  return c;
}
