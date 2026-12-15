import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { PageTitle, ProductCard } from "../components/store";
import { useT, type TKey } from "../lib/i18n";
import { listProducts } from "../lib/store.functions";
import { SITE_URL } from "../lib/site";

export const Route = createFileRoute("/quiz")({
  loader: () => listProducts({ data: { category: "honey" } }),
  head: () => ({
    meta: [{ title: "اكتشف عسلك | Find your honey | Suhail" }, { name: "description", content: "أربعة أسئلة لتعرف أي عسل يناسب ذوقك. Find the honey that suits your taste." }],
    links: [{ rel: "canonical", href: `${SITE_URL}/quiz` }],
  }),
  component: Quiz,
});

const QUESTIONS: { q: TKey; opts: { k: TKey; tags: string[] }[] }[] = [
  { q: "q1", opts: [{ k: "q1a", tags: ["mild"] }, { k: "q1b", tags: ["medium"] }, { k: "q1c", tags: ["strong"] }] },
  { q: "q2", opts: [{ k: "q2a", tags: ["daily"] }, { k: "q2b", tags: ["wellness"] }, { k: "q2c", tags: ["gift", "signature"] }] },
  { q: "q3", opts: [{ k: "q3a", tags: ["runny"] }, { k: "q3b", tags: ["thick"] }] },
  { q: "q4", opts: [{ k: "q4a", tags: ["plain"] }, { k: "q4b", tags: ["herbs"] }, { k: "q4c", tags: ["saffron"] }] },
];

function Quiz() {
  const t = useT();
  const products = Route.useLoaderData();
  const [answers, setAnswers] = useState<string[][]>([]);
  const step = answers.length;
  const done = step >= QUESTIONS.length;
  const picks = done
    ? [...products]
        .map((p) => {
          const tags = p.tags.split(",").map((x) => x.trim());
          const score = answers.flat().reduce((s, tag, i) => s + (tags.includes(tag) ? (i < 1 ? 2 : 1) : 0), 0);
          return { p, score };
        })
        .sort((a, b) => b.score - a.score || a.p.sort - b.p.sort)
        .slice(0, 3)
        .map((x) => x.p)
    : [];
  return (
    <>
      <PageTitle title={done ? t("quiz_result") : t("quiz_title")} sub={done ? undefined : t("quiz_sub")} />
      <div className="mx-auto max-w-7xl px-4 md:px-8">
        {!done ? (
          <div className="mt-10 max-w-2xl">
            <div className="h-1 overflow-hidden rounded-full bg-surface">
              <div className="h-full bg-gold transition-all" style={{ width: `${(step / QUESTIONS.length) * 100}%` }} />
            </div>
            <p className="mt-8 text-sm text-muted">
              {step + 1} / {QUESTIONS.length}
            </p>
            <h2 className="mt-2 font-display text-4xl leading-tight text-cream">{t(QUESTIONS[step].q)}</h2>
            <div className="mt-8 grid gap-3">
              {QUESTIONS[step].opts.map((o) => (
                <button key={o.k} type="button" onClick={() => setAnswers((a) => [...a, o.tags])} className="rounded-2xl border border-gold/25 px-6 py-5 text-start text-lg text-cream transition hover:border-gold hover:bg-gold/10 active:scale-[0.99]">
                  {t(o.k)}
                </button>
              ))}
            </div>
            {step > 0 ? (
              <button type="button" onClick={() => setAnswers((a) => a.slice(0, -1))} className="mt-6 text-sm text-muted underline underline-offset-4">
                {t("back")}
              </button>
            ) : null}
          </div>
        ) : (
          <>
            <div className="mt-10 grid grid-cols-2 gap-x-5 gap-y-12 md:grid-cols-3">
              {picks.map((p) => (
                <ProductCard key={p.id} p={p} />
              ))}
            </div>
            <button type="button" onClick={() => setAnswers([])} className="mt-10 border-b border-gold pb-0.5 text-goldhi">
              {t("quiz_again")}
            </button>
          </>
        )}
      </div>
    </>
  );
}
