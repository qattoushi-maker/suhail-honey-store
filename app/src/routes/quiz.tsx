import { Link, createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { PageTitle, inputCls } from "../components/store";
import { useCart } from "../lib/cart";
import { useLang, useMoney } from "../lib/i18n";
import { claimWelcome, listProducts } from "../lib/store.functions";
import { SITE_URL, inStock, pick, type Product } from "../lib/site";
import { PROFILES, scoreOf, type Answers, type Note, type Profile } from "../lib/taste";

export const Route = createFileRoute("/quiz")({
  loader: () => listProducts({ data: { category: "honey" } }),
  head: () => ({
    meta: [
      { title: "اكتشف عسلك | Find your honey | Suhail" },
      { name: "description", content: "ستة أسئلة عن الطعم والاستعمال لتعرف أي عسل من سهيل يناسب ذوقك. Six questions on taste and use to find your Suhail honey." },
    ],
  }),
  component: Quiz,
});

type Opt = { v: string; ar: string; en: string; img?: string; swatch?: string; sub_ar?: string; sub_en?: string };
type Q = { key: keyof Answers; ar: string; en: string; opts: Opt[] };

const Q_IMG = "/assets/quiz/";
const QUESTIONS: Q[] = [
  {
    key: "who", ar: "لمن العسل؟", en: "Who is the honey for?",
    opts: [
      { v: "me", ar: "لي", en: "For me", img: Q_IMG + "me.jpg" },
      { v: "family", ar: "للعائلة", en: "For the family", img: Q_IMG + "family.jpg" },
      { v: "gift", ar: "هدية", en: "A gift", img: "/assets/gift/box-closed.jpg" },
    ],
  },
  {
    key: "taste", ar: "أي طعم تحب؟", en: "Which taste do you like?",
    opts: [
      { v: "mild", ar: "خفيف وناعم", en: "Light and gentle", sub_ar: "لون فاتح وحلاوة لطيفة", sub_en: "Pale colour, soft sweetness", swatch: "radial-gradient(circle at 35% 30%, #fff4c4, #f3cf6a 55%, #d9a63a)" },
      { v: "balanced", ar: "متوازن", en: "Balanced", sub_ar: "ذهبي بطعم واضح", sub_en: "Golden with a clear taste", swatch: "radial-gradient(circle at 35% 30%, #ffd88a, #d88d1e 55%, #a85d0c)" },
      { v: "strong", ar: "قوي وعميق", en: "Strong and deep", sub_ar: "كهرماني داكن بطعم غني", sub_en: "Dark amber, rich taste", swatch: "radial-gradient(circle at 35% 30%, #d07a2a, #8a3a0c 55%, #4a1a05)" },
    ],
  },
  {
    key: "body", ar: "أي قوام تفضل؟", en: "Which texture do you prefer?",
    opts: [
      { v: "runny", ar: "سائل ينساب", en: "Runny and flowing", sub_ar: "يذوب بسهولة في المشروبات", sub_en: "Melts easily into drinks", swatch: "linear-gradient(180deg, #f6c75a 0%, #e09a26 100%)" },
      { v: "thick", ar: "كثيف", en: "Thick", sub_ar: "ينزل ببطء من الملعقة", sub_en: "Falls slowly from the spoon", swatch: "linear-gradient(180deg, #c8661a 0%, #7a3008 100%)" },
      { v: "creamy", ar: "كريمي يدهن", en: "Creamy, spreadable", sub_ar: "متبلور ناعم على الخبز", sub_en: "Smooth and set, for bread", swatch: "radial-gradient(circle at 40% 35%, #fff8e6, #f1dfae 60%, #d9bf7d)" },
    ],
  },
  {
    key: "use", ar: "كيف ستستعمله غالبا؟", en: "How will you mostly enjoy it?",
    opts: [
      { v: "tea", ar: "مع الشاي والمشروبات", en: "In tea and drinks", img: Q_IMG + "tea.jpg" },
      { v: "breakfast", ar: "مع الفطور والخبز", en: "With breakfast and bread", img: Q_IMG + "breakfast.jpg" },
      { v: "spoon", ar: "بالملعقة صافيا", en: "Straight from the spoon", img: Q_IMG + "spoon.jpg" },
      { v: "cheese", ar: "مع الجبن واللبنة", en: "With cheese and labneh", img: Q_IMG + "cheese.jpg" },
    ],
  },
  {
    key: "note", ar: "أي نكهة تشدك؟", en: "Which flavour draws you in?",
    opts: [
      { v: "floral", ar: "زهرية", en: "Floral", img: Q_IMG + "floral.jpg" },
      { v: "herbal", ar: "عشبية منعشة", en: "Fresh and herbal", img: Q_IMG + "herbal.jpg" },
      { v: "rich", ar: "غنية مثل الكراميل", en: "Rich, like caramel", img: Q_IMG + "rich.jpg" },
      { v: "wild", ar: "برية فيها مرارة خفيفة", en: "Wild, with a light bitterness", img: Q_IMG + "wild.jpg" },
    ],
  },
  {
    key: "budget", ar: "ما ميزانيتك تقريبا؟", en: "Roughly what is your budget?",
    opts: [
      { v: "low", ar: "حتى 120 ر.ق", en: "Up to QAR 120", sub_ar: "لعلبة 250 غ", sub_en: "for a 250 g jar" },
      { v: "mid", ar: "من 120 إلى 250 ر.ق", en: "QAR 120 to 250", sub_ar: "لعلبة 250 غ", sub_en: "for a 250 g jar" },
      { v: "high", ar: "الأندر والأفخم", en: "The rarest and finest", sub_ar: "أكثر من 250 ر.ق", sub_en: "over QAR 250" },
      { v: "any", ar: "لا يهم", en: "It doesn't matter" },
    ],
  },
];

const NOTE_NAME: Record<Note, [string, string]> = {
  floral: ["زهرية", "floral"],
  herbal: ["عشبية", "herbal"],
  rich: ["غنية دافئة", "rich and warm"],
  wild: ["برية", "wild"],
};
const USE_NAME = { tea: ["الشاي والمشروبات", "tea and drinks"], breakfast: ["الفطور والخبز", "breakfast and bread"], spoon: ["الملعقة صافيا", "on its own from the spoon"], cheese: ["الجبن واللبنة", "cheese and labneh"] } as const;

const price250 = (p: Product) => {
  const v = p.variants.filter((x) => x.active && x.stock > 0).sort((a, b) => a.price - b.price);
  return v[0]?.price ?? Math.min(...p.variants.map((x) => x.price));
};

function Bar({ label, value }: { label: string; value: number }) {
  return (
    <div>
      <div className="flex justify-between text-sm text-muted"><span>{label}</span></div>
      <div className="mt-1.5 flex gap-1">
        {[1, 2, 3, 4, 5].map((i) => (
          <span key={i} className={`h-2 flex-1 rounded-full ${i <= Math.round(value) ? "bg-gold" : "bg-gold/15"}`} />
        ))}
      </div>
    </div>
  );
}

function Quiz() {
  const lang = useLang();
  const fmt = useMoney();
  const products = Route.useLoaderData();
  const { addItem } = useCart();
  const [a, setA] = useState<Answers>({});
  const [step, setStep] = useState(0);
  const done = step >= QUESTIONS.length;

  const ranked = useMemo(() => {
    if (!done) return [];
    return products
      .filter((p) => PROFILES[p.slug] && inStock(p))
      .map((p) => ({ p, pr: PROFILES[p.slug] as Profile, score: scoreOf(PROFILES[p.slug], price250(p), a) }))
      .sort((x, y) => y.score - x.score || x.p.sort - y.p.sort);
  }, [done, products, a]);

  const best = ranked[0];
  const lighter = best ? ranked.find((r) => r.p.id !== best.p.id && r.pr.strength < best.pr.strength) : undefined;
  const stronger = best ? ranked.find((r) => r.p.id !== best.p.id && r.pr.strength > best.pr.strength) : undefined;

  const answer = (k: keyof Answers, v: string) => {
    setA((x) => ({ ...x, [k]: v }));
    setStep((s) => s + 1);
  };
  const restart = () => {
    setA({});
    setStep(0);
  };

  return (
    <>
      <PageTitle
        title={done ? pick(lang, "عسلك", "Your honey") : pick(lang, "اكتشف عسلك", "Find your honey")}
        sub={done ? undefined : pick(lang, "ستة أسئلة سريعة عن الطعم والاستعمال، ونختار لك العسل الأقرب لذوقك.", "Six quick questions on taste and use, and we pick the honey closest to your liking.")}
      />
      <div className="mx-auto max-w-7xl px-4 pb-24 md:px-8">
        {!done ? (
          <QuestionView q={QUESTIONS[step]} step={step} onPick={answer} onBack={() => setStep((s) => Math.max(0, s - 1))} />
        ) : best ? (
          <Result best={best} lighter={lighter} stronger={stronger} a={a} onAdd={(p) => { const v = p.variants.filter((x) => x.active && x.stock > 0).sort((x, y) => x.price - y.price)[0]; if (v) addItem(p, v); }} fmt={fmt} restart={restart} />
        ) : (
          <p className="mt-10 text-muted">{pick(lang, "لا توجد أنواع متوفرة الآن.", "Nothing is in stock right now.")}</p>
        )}
      </div>
    </>
  );
}

function QuestionView({ q, step, onPick, onBack }: { q: Q; step: number; onPick: (k: keyof Answers, v: string) => void; onBack: () => void }) {
  const lang = useLang();
  const visual = q.opts.some((o) => o.img || o.swatch);
  return (
    <div className="mt-10">
      <div className="h-1 max-w-2xl overflow-hidden rounded-full bg-surface">
        <div className="h-full bg-gold transition-all" style={{ width: `${(step / QUESTIONS.length) * 100}%` }} />
      </div>
      <p className="mt-8 text-sm text-muted">{step + 1} / {QUESTIONS.length}</p>
      <h2 className="mt-2 font-display text-4xl leading-tight text-cream">{pick(lang, q.ar, q.en)}</h2>
      <div className={`mt-8 grid gap-4 ${visual ? (q.opts.length === 4 ? "grid-cols-2 md:grid-cols-4" : "grid-cols-1 sm:grid-cols-3") : "max-w-2xl"}`}>
        {q.opts.map((o) => (
          <button
            key={o.v}
            type="button"
            onClick={() => onPick(q.key, o.v)}
            className={`group overflow-hidden rounded-2xl border border-gold/25 text-start transition hover:border-gold hover:bg-gold/10 active:scale-[0.99] ${visual ? "" : "px-6 py-5"}`}
          >
            {o.img ? (
              <img src={o.img} alt="" width={800} height={600} loading="lazy" className="aspect-[4/3] w-full object-cover transition duration-700 group-hover:scale-[1.03]" />
            ) : o.swatch ? (
              <div className="flex aspect-[4/3] w-full items-center justify-center bg-surface">
                <span className="h-24 w-24 rounded-full shadow-[0_10px_30px_rgba(0,0,0,0.45)] md:h-28 md:w-28" style={{ background: o.swatch }} />
              </div>
            ) : null}
            <div className={visual ? "px-4 py-4" : ""}>
              <span className="block text-lg text-cream">{pick(lang, o.ar, o.en)}</span>
              {o.sub_ar ? <span className="mt-1 block text-sm text-muted">{pick(lang, o.sub_ar, o.sub_en)}</span> : null}
            </div>
          </button>
        ))}
      </div>
      {step > 0 ? (
        <button type="button" onClick={onBack} className="mt-6 text-sm text-muted underline underline-offset-4">
          {pick(lang, "رجوع", "Back")}
        </button>
      ) : null}
    </div>
  );
}

type Ranked = { p: Product; pr: Profile; score: number };

function Result({ best, lighter, stronger, a, onAdd, fmt, restart }: { best: Ranked; lighter?: Ranked; stronger?: Ranked; a: Answers; onAdd: (p: Product) => void; fmt: (n: number) => string; restart: () => void }) {
  const lang = useLang();
  const { p, pr } = best;
  const name = pick(lang, p.name_ar, p.name_en);
  const tasteW = { mild: ["طعما خفيفا", "a light taste"], balanced: ["طعما متوازنا", "a balanced taste"], strong: ["طعما قويا", "a strong taste"] } as const;
  const bodyW = { runny: ["قواما سائلا", "a runny texture"], thick: ["قواما كثيفا", "a thick texture"], creamy: ["قواما كريميا", "a creamy texture"] } as const;
  const bits = [a.taste && tasteW[a.taste], a.body && bodyW[a.body], a.note && ([`نكهة ${NOTE_NAME[a.note][0]}`, `${NOTE_NAME[a.note][1]} notes`] as const)].filter(Boolean) as (readonly [string, string])[];
  const lead = pick(
    lang,
    `اخترت ${bits.map((b) => b[0]).join(" و")}، وهذا أقرب ما يكون إلى ${p.name_ar}.`,
    `You chose ${bits.map((b) => b[1]).join(", ")}. The closest match is ${p.name_en}.`,
  );
  const desc = pick(lang, p.desc_ar, p.desc_en).trim().split(/(?<=[.!؟])\s/)[0];
  const share = pick(
    lang,
    `اكتشفت عسلي في سهيل للعسل: ${p.name_ar} (تطابق ${best.score}٪). اكتشف عسلك أنت: ${SITE_URL}/quiz`,
    `I found my honey at Suhail Honey: ${p.name_en} (${best.score}% match). Find yours: ${SITE_URL}/quiz`,
  );
  const scene = (p.gallery || "").split("\n").map((x) => x.trim()).find((x) => x.includes("-scene")) || p.image;

  return (
    <div className="mt-10">
      <div className="grid gap-10 md:grid-cols-[1.1fr_1fr] md:items-start">
        <div className="overflow-hidden rounded-3xl bg-blush">
          <img src={scene} alt={name} width={900} height={900} className="aspect-square w-full object-cover" />
        </div>
        <div>
          <p className="text-sm tracking-wide text-gold">{pick(lang, `تطابق ${best.score}٪ مع ذوقك`, `${best.score}% match with your taste`)}</p>
          <h2 className="mt-2 font-display text-5xl leading-tight text-cream">{name}</h2>
          <p className="mt-4 text-lg leading-relaxed text-cream/90">{lead}</p>
          {desc ? <p className="mt-3 leading-relaxed text-muted">{desc}</p> : null}

          <div className="mt-8 grid gap-4 rounded-2xl border border-gold/20 bg-surface/60 p-5">
            <p className="font-display text-xl text-cream">{pick(lang, "بطاقة النكهة", "Flavour card")}</p>
            <Bar label={pick(lang, "قوة الطعم", "Strength")} value={pr.strength} />
            <Bar label={pick(lang, "كثافة القوام", "Thickness")} value={pr.body} />
            <div className="flex flex-wrap gap-x-6 gap-y-1 text-sm">
              <span className="text-muted">{pick(lang, "النكهة:", "Notes:")} <span className="text-cream">{pick(lang, NOTE_NAME[pr.note][0], NOTE_NAME[pr.note][1])}</span></span>
              <span className="text-muted">{pick(lang, "ألذ مع:", "Best with:")} <span className="text-cream">{pr.uses.map((u) => pick(lang, USE_NAME[u][0], USE_NAME[u][1])).join(pick(lang, "، ", ", "))}</span></span>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <button type="button" onClick={() => onAdd(p)} className="rounded-full bg-gold px-7 py-3 font-semibold text-ground transition hover:bg-goldhi">
              {pick(lang, "أضف للسلة", "Add to cart")} · {fmt(price250(p))}
            </button>
            <Link to="/p/$slug" params={{ slug: p.slug }} className="rounded-full border border-gold/40 px-6 py-3 text-cream hover:border-gold">
              {pick(lang, "اختر الحجم", "Choose size")}
            </Link>
            {a.who === "gift" ? (
              <Link to="/gift" search={{ honey: p.slug }} className="rounded-full border border-gold px-6 py-3 text-goldhi hover:bg-gold/10">
                🎁 {pick(lang, "اجعله هدية", "Make it a gift")}
              </Link>
            ) : null}
          </div>
          {a.who === "family" ? (
            <p className="mt-4 text-sm text-muted">{pick(lang, "ملاحظة: لا يعطى العسل للرضع دون السنة الأولى.", "Note: honey should not be given to babies under one year old.")}</p>
          ) : null}

          <div className="mt-6 flex flex-wrap gap-4 text-sm">
            <a href={`https://wa.me/?text=${encodeURIComponent(share)}`} target="_blank" rel="noopener" className="border-b border-gold/50 pb-0.5 text-cream hover:text-goldhi">
              {pick(lang, "شارك نتيجتك على واتساب", "Share on WhatsApp")}
            </a>
            <button type="button" onClick={restart} className="border-b border-gold/50 pb-0.5 text-cream hover:text-goldhi">
              {pick(lang, "أعد الاختبار", "Take it again")}
            </button>
          </div>
        </div>
      </div>

      {lighter || stronger ? (
        <div className="mt-16">
          <h3 className="font-display text-3xl text-cream">{pick(lang, "بديلان قريبان", "Two close alternatives")}</h3>
          <div className="mt-6 grid gap-5 sm:grid-cols-2">
            {[
              lighter && { r: lighter, t: pick(lang, "إن أردت أخف", "If you want it lighter") },
              stronger && { r: stronger, t: pick(lang, "إن أردت أقوى", "If you want it stronger") },
            ].filter(Boolean).map((x) => {
              const { r, t } = x as { r: Ranked; t: string };
              return (
                <Link key={r.p.id} to="/p/$slug" params={{ slug: r.p.slug }} className="flex items-center gap-4 rounded-2xl border border-gold/20 p-4 transition hover:border-gold">
                  <img src={r.p.image} alt="" width={200} height={200} loading="lazy" className="h-24 w-24 rounded-xl bg-blush object-cover" />
                  <div>
                    <p className="text-sm text-gold">{t}</p>
                    <p className="mt-1 font-display text-xl text-cream">{pick(lang, r.p.name_ar, r.p.name_en)}</p>
                    <p className="mt-1 text-sm text-muted">{pick(lang, `تطابق ${r.score}٪`, `${r.score}% match`)} · {fmt(price250(r.p))}</p>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      ) : null}

      <CodeOffer name={pick(lang, p.name_ar, p.name_en)} />
    </div>
  );
}

function CodeOffer({ name }: { name: string }) {
  const lang = useLang();
  const [email, setEmail] = useState("");
  const [state, setState] = useState<{ code?: string; used?: boolean; err?: boolean; busy?: boolean }>({});
  return (
    <div className="mt-16 rounded-3xl border border-gold/25 bg-surface/60 p-6 md:p-8">
      <h3 className="font-display text-3xl text-cream">{pick(lang, "خصم 10٪ على أول طلب", "10% off your first order")}</h3>
      <p className="mt-2 text-muted">{pick(lang, `اكتب بريدك لنحفظ نتيجتك (${name}) ونعطيك كود خصم لمرة واحدة. اختياري.`, `Add your email to keep your result (${name}) and get a one-time discount code. Optional.`)}</p>
      {state.code ? (
        <p className="mt-5 text-lg text-cream">
          {pick(lang, "كودك:", "Your code:")} <span className="select-all rounded-lg bg-gold/15 px-3 py-1 font-semibold tracking-wider text-goldhi" dir="ltr">{state.code}</span>
          {state.used ? <span className="ms-3 text-sm text-muted">{pick(lang, "(مستخدم من قبل)", "(already used)")}</span> : null}
        </p>
      ) : state.used ? (
        <p className="mt-5 text-muted">{pick(lang, "هذا البريد له طلبات سابقة، والكود للزبائن الجدد فقط. شكرا لك.", "This email has ordered before; the code is for new customers. Thank you.")}</p>
      ) : (
        <form
          className="mt-5 flex max-w-xl flex-wrap gap-3"
          onSubmit={async (e) => {
            e.preventDefault();
            setState({ busy: true });
            try {
              const r = await claimWelcome({ data: { email: email.trim().toLowerCase(), source: "quiz" } });
              setState({ code: r.code || undefined, used: r.used });
            } catch {
              setState({ err: true });
            }
          }}
        >
          <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder={pick(lang, "بريدك الإلكتروني", "Your email")} className={`${inputCls} min-w-[220px] flex-1`} dir="ltr" />
          <button disabled={state.busy} className="rounded-full bg-gold px-6 py-3 font-semibold text-ground disabled:opacity-60">{pick(lang, "أرسل الكود", "Get my code")}</button>
          {state.err ? <p className="w-full text-sm text-red-300">{pick(lang, "تأكد من البريد وحاول مرة أخرى.", "Check the email and try again.")}</p> : null}
        </form>
      )}
    </div>
  );
}
