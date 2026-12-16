import { createContext, useContext, type ReactNode } from "react";
import { CATEGORIES, DEFAULT_SETTINGS, type CategoryId } from "./site";

const Ctx = createContext<readonly CategoryId[]>(DEFAULT_SETTINGS.comingSoon);

export function ComingSoonProvider({ list, children }: { list?: readonly CategoryId[]; children: ReactNode }) {
  return <Ctx.Provider value={list ?? DEFAULT_SETTINGS.comingSoon}>{children}</Ctx.Provider>;
}

/** Which categories are greyed out as "coming soon" (set in admin Settings). */
export function useComingSoon() {
  const list = useContext(Ctx);
  const isSoon = (c: string) => (list as readonly string[]).includes(c);
  return { isSoon, live: CATEGORIES.filter((c) => !isSoon(c.id)) };
}
