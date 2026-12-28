// Taste profiles for the "Find your honey" quiz. Taste and use only: no health claims.
export type Note = "floral" | "herbal" | "rich" | "wild";
export type Use = "tea" | "breakfast" | "spoon" | "cheese";
export type Profile = { strength: number; body: number; creamy?: boolean; note: Note; uses: Use[] };

export const PROFILES: Record<string, Profile> = {
  "sidr-honey": { strength: 4, body: 5, note: "rich", uses: ["spoon", "breakfast"] },
  "p-my071hw8": { strength: 4, body: 5, note: "rich", uses: ["spoon"] },
  "luban-honey": { strength: 3, body: 3, note: "floral", uses: ["spoon", "tea"] },
  "samar-honey": { strength: 4, body: 4, note: "rich", uses: ["spoon", "breakfast"] },
  "tuf-honey": { strength: 2, body: 3, note: "floral", uses: ["breakfast", "tea"] },
  "sarb-honey": { strength: 3, body: 4, note: "floral", uses: ["spoon", "breakfast"] },
  "annual-honey": { strength: 3, body: 5, note: "rich", uses: ["spoon", "breakfast"] },
  "gum-arabic-honey": { strength: 1, body: 2, note: "floral", uses: ["tea"] },
  "arabic-comb-honey": { strength: 3, body: 3, note: "floral", uses: ["breakfast", "spoon"] },
  "sal-honey": { strength: 3, body: 3, note: "floral", uses: ["breakfast", "tea"] },
  "anzar-turkish-honey": { strength: 3, body: 4, note: "floral", uses: ["spoon"] },
  "marar-honey": { strength: 5, body: 3, note: "wild", uses: ["cheese"] },
  "aloe-honey": { strength: 5, body: 4, note: "wild", uses: ["cheese", "spoon"] },
  "majra-honey": { strength: 3, body: 3, note: "floral", uses: ["breakfast", "tea"] },
  "eucalyptus-honey": { strength: 3, body: 3, note: "herbal", uses: ["tea"] },
  "parsley-honey": { strength: 4, body: 5, creamy: true, note: "herbal", uses: ["breakfast"] },
  "arugula-honey": { strength: 5, body: 4, creamy: true, note: "herbal", uses: ["cheese", "breakfast"] },
  "wildflower-honey": { strength: 2, body: 3, note: "floral", uses: ["breakfast", "tea"] },
  "jijan-honey": { strength: 4, body: 4, note: "wild", uses: ["spoon", "cheese"] },
  "suhail-saffron-blend": { strength: 3, body: 3, note: "rich", uses: ["spoon", "tea"] },
};

export type Answers = {
  who?: "me" | "family" | "gift";
  taste?: "mild" | "balanced" | "strong";
  body?: "runny" | "thick" | "creamy";
  use?: Use;
  note?: Note;
  budget?: "low" | "mid" | "high" | "any";
};

const TASTE_T = { mild: 1.5, balanced: 3, strong: 4.6 };
const BODY_T = { runny: 2, thick: 4.6, creamy: 5 };

export function inBudget(price: number, b: Answers["budget"]) {
  if (!b || b === "any") return true;
  if (b === "low") return price <= 120;
  if (b === "mid") return price > 90 && price <= 250;
  return price >= 150;
}

/** Match score 0..100 for a profile against the answers. */
export function scoreOf(pr: Profile, price: number, a: Answers): number {
  let s = 0;
  if (a.taste) s += 32 * (1 - Math.abs(pr.strength - TASTE_T[a.taste]) / 4);
  if (a.body) {
    if (a.body === "creamy") s += pr.creamy ? 18 : 18 * (1 - Math.abs(pr.body - 5) / 4) * 0.6;
    else s += 18 * (1 - Math.abs(pr.body - BODY_T[a.body]) / 4) * (pr.creamy && a.body === "runny" ? 0.4 : 1);
  }
  if (a.note) s += pr.note === a.note ? 22 : (a.note === "rich" && pr.note === "wild") || (a.note === "wild" && pr.note === "rich") ? 8 : 0;
  if (a.use) s += pr.uses[0] === a.use ? 14 : pr.uses.includes(a.use) ? 11 : 2;
  s += inBudget(price, a.budget) ? 14 : 0;
  return Math.max(0, Math.min(100, Math.round(s)));
}
