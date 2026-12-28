import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { adminCartDraftAction, adminCartDrafts } from "../lib/admin.functions";
import { waLink } from "../lib/site";
import { useA } from "./admin-ui";

/** Checkouts that were started but not finished, with a one-tap WhatsApp reminder. */
export function CartDraftsTab() {
  const a = useA();
  const { data, refetch, isLoading } = useQuery({ queryKey: ["cart-drafts"], queryFn: () => adminCartDrafts() });
  const [busy, setBusy] = useState<number | null>(null);
  const act = async (id: number, action: "reminded" | "delete") => {
    setBusy(id);
    await adminCartDraftAction({ data: { id, action } }).catch(() => null);
    await refetch();
    setBusy(null);
  };
  const msg = (name: string, items: { n: string; q: number }[], lang: string) =>
    lang === "en"
      ? `Hello ${name || ""}, this is Suhail Honey 🍯\nWe noticed you left some honey in your cart:\n${items.map((i) => `- ${i.n} x${i.q}`).join("\n")}\nYou can finish your order here: https://suhailhoneys.com/cart\nAny questions? Just reply to this message.`
      : `مرحبا ${name || ""}، معك سهيل للعسل 🍯\nلاحظنا أن طلبك لم يكتمل، وما زالت هذه في سلتك:\n${items.map((i) => `- ${i.n} ×${i.q}`).join("\n")}\nتقدر تكمل طلبك من هنا: https://suhailhoneys.com/cart\nولأي سؤال رد على هذه الرسالة.`;
  if (isLoading) return <p className="text-muted">{a("جار التحميل...", "Loading...")}</p>;
  const rows = data ?? [];
  return (
    <div className="space-y-4">
      <p className="max-w-3xl text-sm text-muted">
        {a(
          "هنا العملاء الذين كتبوا رقمهم أو إيميلهم في صفحة إتمام الطلب ولم يكملوا الطلب (بعد 30 دقيقة). اضغط «تذكير على واتساب» لتفتح رسالة جاهزة، ثم «تم التذكير». يختفي العميل من القائمة تلقائيا إذا أكمل طلبه.",
          "Customers who entered their phone or email at checkout but did not finish (after 30 minutes). Tap “Remind on WhatsApp” to open a ready message, then “Reminded”. They leave this list on their own when they complete an order.",
        )}
      </p>
      {rows.length === 0 ? <p className="rounded-2xl border border-gold/15 bg-navy p-6 text-center text-muted">{a("لا توجد سلات متروكة الآن.", "No abandoned carts right now.")}</p> : null}
      <div className="grid gap-3 md:grid-cols-2">
        {rows.map((r) => {
          let items: { n: string; q: number }[] = [];
          try {
            items = JSON.parse(r.items);
          } catch {
            /* ignore */
          }
          const digits = r.phone.replace(/\D/g, "");
          return (
            <div key={r.id} className="space-y-2 rounded-2xl border border-gold/15 bg-navy p-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <p className="font-semibold text-cream">{r.name || a("بدون اسم", "No name")}</p>
                <p className="text-xs text-muted" dir="ltr">{r.updated_at.slice(0, 16)}</p>
              </div>
              <p className="text-sm text-cream/80" dir="ltr">{r.phone}{r.email ? ` · ${r.email}` : ""}</p>
              <ul className="text-sm text-cream/80">
                {items.map((i, k) => (
                  <li key={k}>• {i.n} ×{i.q}</li>
                ))}
              </ul>
              {r.total ? <p className="text-sm text-goldhi">{r.total} {a("ر.ق", "QAR")}</p> : null}
              <div className="flex flex-wrap gap-2 pt-1">
                {digits.length >= 8 ? (
                  <a href={waLink(digits, msg(r.name, items, r.lang))} target="_blank" rel="noopener noreferrer" className="rounded-lg bg-[#1f8f55] px-3 py-1.5 text-sm font-semibold text-white hover:brightness-110">
                    {a("تذكير على واتساب", "Remind on WhatsApp")}
                  </a>
                ) : null}
                <button type="button" disabled={busy === r.id} onClick={() => void act(r.id, "reminded")} className={`rounded-lg border px-3 py-1.5 text-sm ${r.reminded_at ? "border-emerald-400/40 text-emerald-200" : "border-gold/30 text-cream"}`}>
                  {r.reminded_at ? `✓ ${a("تم التذكير", "Reminded")}` : a("تم التذكير", "Mark reminded")}
                </button>
                <button type="button" disabled={busy === r.id} onClick={() => void act(r.id, "delete")} className="rounded-lg border border-red-400/30 px-3 py-1.5 text-sm text-red-200">
                  {a("حذف", "Delete")}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
