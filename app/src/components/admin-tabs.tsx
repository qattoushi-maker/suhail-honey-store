import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

import {
  adminAddStaff,
  adminAdjustStock,
  adminChangePassword,
  adminCustomers,
  adminDashboard,
  adminDiscounts,
  adminGetSettings,
  adminMessages,
  adminOrder,
  adminOrders,
  adminProducts,
  adminSaveDiscount,
  adminSaveProduct,
  adminSaveSettings,
  adminSaveGiftVip,
  adminSetHomeTile,
  adminSetMessage,
  adminStaff,
  adminStockMoves,
  adminToggleStaff,
  adminUpdateOrder,
  type DiscountRow,
} from "../lib/admin.functions";
import { useLang } from "../lib/i18n";
import {
  CATEGORIES,
  ORDER_STATUSES,
  SLOTS,
  STATUS_LABELS,
  money,
  pick,
  waLink,
  type OrderStatus,
  type Product,
  type StoreSettings,
  VIP_DEFAULTS,
  VIP_TILE,
  type GiftVip,
  type VipBoxText,
  type VipId,
  VIP_IDS,
  vipKind,
} from "../lib/site";
import { Btn, Card, Empty, L, Skeleton, Stat, aInput, downloadCsv, fmtDate, useA } from "./admin-ui";
import { adminDeleteProduct, adminGetComingSoon, adminKeysStatus, adminReorderProducts, adminPayLink, adminSaveKeys, adminSetComingSoon, adminTestEmail } from "../lib/admin.functions";

const statusTone: Record<string, string> = {
  new: "bg-gold text-ground",
  confirmed: "bg-sky-300/20 text-sky-200",
  preparing: "bg-amber-300/20 text-amber-200",
  out_for_delivery: "bg-indigo-300/20 text-indigo-200",
  delivered: "bg-emerald-300/20 text-emerald-200",
  cancelled: "bg-red-300/15 text-red-200",
  returned: "bg-zinc-300/15 text-zinc-200",
};

function PayLinkButton({ id, phone, name, number }: { id: number; phone: string; name: string; number: string }) {
  const a = useA();
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [url, setUrl] = useState("");
  const to = phone.replace(/\D/g, "");
  return (
    <div className="mt-2 space-y-2">
      {url ? (
        <>
          <a href={waLink(to.length <= 8 ? `974${to}` : to, `مرحبا ${name}، رابط دفع طلبك ${number} من سهيل:\n${url}`)} target="_blank" rel="noopener noreferrer" className="inline-block rounded-lg border border-[#1f8f55] px-3 py-1.5 text-[#4fd18b]">
            {a("إرسال رابط الدفع على واتساب", "Send payment link on WhatsApp")}
          </a>
          <input readOnly dir="ltr" value={url} onFocus={(e) => e.currentTarget.select()} className={`${aInput} py-1.5 text-xs`} aria-label="payment link" />
        </>
      ) : (
        <button
          type="button"
          disabled={busy}
          className="rounded-lg border border-gold/50 px-3 py-1.5 text-goldhi disabled:opacity-60"
          onClick={async () => {
            setMsg("");
            setBusy(true);
            const r = await adminPayLink({ data: { id } }).catch(() => ({ ok: false as const, error: "" }));
            setBusy(false);
            if (!r.ok || !("url" in r) || !r.url) {
              setMsg("error" in r && r.error === "no_gateway" ? a("اربط MyFatoorah من الإعدادات أولا", "Connect MyFatoorah in Settings first") : a("تعذر إنشاء الرابط", "Could not create the link"));
              return;
            }
            setUrl(r.url);
          }}
        >
          {busy ? a("جار إنشاء الرابط...", "Creating link...") : a("إنشاء رابط دفع", "Create payment link")}
        </button>
      )}
      {msg ? <p className="text-xs text-red-300">{msg}</p> : null}
    </div>
  );
}

function PayChip({ o }: { o: { payment: string; payment_status: string; pay_test?: number } }) {
  const a = useA();
  const label =
    o.payment_status === "paid"
      ? a("مدفوع", "Paid")
      : o.payment_status === "refunded"
        ? a("مسترد", "Refunded")
        : o.payment === "cod"
          ? a("عند الاستلام", "COD")
          : a("بانتظار الدفع", "Awaiting payment");
  const tone = o.payment_status === "paid" ? "text-emerald-300" : o.payment === "cod" ? "text-muted" : "text-amber-300";
  return (
    <span className={`block text-xs ${tone}`}>
      {label}
      {o.pay_test ? " · TEST" : ""}
    </span>
  );
}

function StatusPill({ s }: { s: string }) {
  const lang = useLang();
  const lab = STATUS_LABELS[s as OrderStatus];
  return <span className={`rounded-full px-2.5 py-1 text-xs ${statusTone[s] ?? ""}`}>{lab ? pick(lang, lab.ar, lab.en) : s}</span>;
}

// ---------------- Dashboard ----------------
export function DashboardTab({ go }: { go: (tab: string) => void }) {
  const a = useA();
  const lang = useLang();
  const { data } = useQuery({ queryKey: ["dash"], queryFn: () => adminDashboard() });
  if (!data) return <Skeleton />;
  const newCount = data.byStatus.find((s) => s.status === "new")?.n ?? 0;
  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label={a("مبيعات اليوم", "Sales today")} value={money(data.today?.revenue ?? 0, lang)} sub={`${data.today?.orders ?? 0} ${a("طلب", (data.today?.orders ?? 0) === 1 ? "order" : "orders")}`} />
        <Stat label={a("آخر 7 أيام", "Last 7 days")} value={money(data.week?.revenue ?? 0, lang)} sub={`${data.week?.orders ?? 0} ${a("طلب", (data.week?.orders ?? 0) === 1 ? "order" : "orders")}`} />
        <Stat label={a("آخر 30 يوما", "Last 30 days")} value={money(data.month?.revenue ?? 0, lang)} sub={`${data.month?.orders ?? 0} ${a("طلب", (data.month?.orders ?? 0) === 1 ? "order" : "orders")}`} />
        <Stat label={a("العملاء المسجلون", "Registered customers")} value={String(data.customers)} sub={`${data.openMessages} ${a("رسالة مفتوحة", "open messages")}`} />
      </div>
      {newCount ? (
        <button type="button" onClick={() => go("orders")} className="w-full rounded-2xl bg-gold px-5 py-4 text-start font-semibold text-ground">
          {a(`لديك ${newCount} طلب جديد بانتظار التأكيد`, `You have ${newCount} new ${newCount === 1 ? "order" : "orders"} waiting for confirmation`)}
        </button>
      ) : null}
      <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr]">
        <Card title={a("المبيعات اليومية (30 يوما)", "Daily sales (30 days)")}>
          {data.daily.length ? (
            <div className="h-64" dir="ltr">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={fill30(data.daily)}>
                  <XAxis dataKey="day" tick={{ fill: "#9DA9C0", fontSize: 11 }} tickFormatter={(d: string) => d.slice(5)} />
                  <YAxis tick={{ fill: "#9DA9C0", fontSize: 11 }} width={48} />
                  <Tooltip cursor={{ fill: "rgba(196,154,108,.08)" }} formatter={(v) => [money(Number(v), lang), a("المبيعات", "Sales")]} contentStyle={{ background: "#10234A", border: "1px solid rgba(196,154,108,.3)", color: "#F4E9DD" }} />
                  <Bar dataKey="revenue" fill="#C49A6C" radius={[4, 4, 0, 0]} maxBarSize={18} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <Empty text={a("لا توجد مبيعات بعد", "No sales yet")} />
          )}
        </Card>
        <Card title={a("الأكثر مبيعا", "Best sellers")}>
          {data.top.length ? (
            <ul className="space-y-2 text-sm">
              {data.top.map((p) => (
                <li key={p.name} className="flex justify-between gap-3">
                  <span>{pick(lang, p.name.split(" | ")[0], p.name.split(" | ")[1] ?? p.name)}</span>
                  <span className="text-muted">{p.qty}</span>
                </li>
              ))}
            </ul>
          ) : (
            <Empty text={a("لا توجد بيانات بعد", "No data yet")} />
          )}
        </Card>
      </div>
      <Card title={a(`تنبيه المخزون (${data.lowStock} أو أقل)`, `Low stock (${data.lowStock} or less)`)} actions={<Btn tone="ghost" onClick={() => go("stock")}>{a("إدارة المخزون", "Manage stock")}</Btn>}>
        {data.low.length ? (
          <ul className="grid gap-2 text-sm sm:grid-cols-2">
            {data.low.map((v) => (
              <li key={v.id} className="flex justify-between rounded-lg bg-ground px-3 py-2">
                <span>
                  {pick(lang, v.name_ar, v.name_en)} · {pick(lang, v.label_ar, v.label_en)}
                </span>
                <span className={v.stock === 0 ? "text-red-300" : "text-goldhi"}>{v.stock}</span>
              </li>
            ))}
          </ul>
        ) : (
          <Empty text={a("كل المنتجات متوفرة بكميات جيدة", "All products are well stocked")} />
        )}
      </Card>
    </div>
  );
}

// ---------------- Orders ----------------
export function OrdersTab() {
  const a = useA();
  const lang = useLang();
  const [status, setStatus] = useState("");
  const [q, setQ] = useState("");
  const [open, setOpen] = useState<number | null>(null);
  const { data } = useQuery({ queryKey: ["orders", status, q], queryFn: () => adminOrders({ data: { status, q } }) });
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={a("بحث برقم الطلب أو الاسم أو الجوال", "Search number, name or phone")} className={`${aInput} max-w-xs`} />
        <select value={status} onChange={(e) => setStatus(e.target.value)} className={`${aInput} w-auto`}>
          <option value="">{a("كل الحالات", "All statuses")}</option>
          {ORDER_STATUSES.map((s) => (
            <option key={s} value={s}>
              {pick(lang, STATUS_LABELS[s].ar, STATUS_LABELS[s].en)}
            </option>
          ))}
        </select>
        {data?.length ? (
          <Btn
            tone="ghost"
            onClick={() =>
              downloadCsv("orders.csv", [
                ["number", "date", "name", "phone", "zone", "address", "total", "status", "payment"],
                ...data.map((o) => [o.number, o.created_at, o.name, o.phone, o.zone, o.address, o.total, o.status, o.payment_status]),
              ])
            }
          >
            {a("تصدير CSV", "Export CSV")}
          </Btn>
        ) : null}
      </div>
      {!data ? (
        <Skeleton />
      ) : !data.length ? (
        <Empty text={a("لا توجد طلبات", "No orders")} />
      ) : (
        <>
        <ul className="space-y-3 md:hidden">
          {data.map((o) => (
            <li key={o.id}>
              <button type="button" onClick={() => setOpen(o.id)} className="w-full rounded-2xl border border-gold/15 bg-navy/60 p-4 text-start active:bg-navy">
                <div className="flex items-center justify-between gap-3">
                  <span className="font-mono text-sm text-goldhi" dir="ltr">{o.number}</span>
                  <StatusPill s={o.status} />
                </div>
                <div className="mt-2 flex items-end justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate text-cream">{o.name}</p>
                    <p className="text-xs text-muted" dir="ltr">{o.phone}</p>
                    <p className="text-xs text-muted">
                      {pick(lang, o.zone.split(" | ")[0], o.zone.split(" | ")[1] ?? o.zone)}
                      {o.city ? ` · ${o.city}` : ""} · {fmtDate(o.created_at, lang)}
                    </p>
                  </div>
                  <div className="shrink-0 text-end tabular-nums">
                    <p className="text-cream">{money(o.total, lang)}</p>
                    {o.currency && o.currency !== "QAR" && o.total_local ? <p className="text-xs text-muted" dir="ltr">{o.total_local} {o.currency}</p> : null}
                    <PayChip o={o} />
                  </div>
                </div>
              </button>
            </li>
          ))}
        </ul>
        <div className="hidden overflow-x-auto rounded-2xl border border-gold/15 md:block">
          <table className="w-full min-w-[760px] text-sm">
            <thead className="bg-navy text-muted">
              <tr className="text-start">
                <th className="p-3 text-start">{a("الطلب", "Order")}</th>
                <th className="p-3 text-start">{a("العميل", "Customer")}</th>
                <th className="p-3 text-start">{a("المنطقة", "Area")}</th>
                <th className="p-3 text-start">{a("الإجمالي", "Total")}</th>
                <th className="p-3 text-start">{a("الحالة", "Status")}</th>
                <th className="p-3 text-start">{a("التاريخ", "Date")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gold/10">
              {data.map((o) => (
                <tr key={o.id} onClick={() => setOpen(o.id)} className="cursor-pointer hover:bg-navy/60">
                  <td className="p-3 font-mono text-goldhi" dir="ltr">{o.number}</td>
                  <td className="p-3">
                    {o.name}
                    <span className="block text-xs text-muted" dir="ltr">{o.phone}</span>
                  </td>
                  <td className="p-3">
                    {pick(lang, o.zone.split(" | ")[0], o.zone.split(" | ")[1] ?? o.zone)}
                    {o.city ? <span className="block text-xs text-muted">{o.city}</span> : null}
                  </td>
                  <td className="p-3 tabular-nums">
                    {money(o.total, lang)}
                    {o.currency && o.currency !== "QAR" && o.total_local ? <span className="block text-xs text-muted" dir="ltr">{o.total_local} {o.currency}</span> : null}
                    <PayChip o={o} />
                  </td>
                  <td className="p-3"><StatusPill s={o.status} /></td>
                  <td className="p-3 text-muted">{fmtDate(o.created_at, lang)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        </>
      )}
      {open ? <OrderDrawer id={open} onClose={() => setOpen(null)} /> : null}
    </div>
  );
}

function OrderDrawer({ id, onClose }: { id: number; onClose: () => void }) {
  const a = useA();
  const lang = useLang();
  const qc = useQueryClient();
  const { data, refetch } = useQuery({ queryKey: ["order", id], queryFn: () => adminOrder({ data: { id } }) });
  const [note, setNote] = useState<string | null>(null);
  const update = async (patch: { status?: OrderStatus; payment_status?: "unpaid" | "paid" | "refunded"; admin_note?: string }) => {
    await adminUpdateOrder({ data: { id, ...patch } });
    await refetch();
    void qc.invalidateQueries({ queryKey: ["orders"] });
    void qc.invalidateQueries({ queryKey: ["dash"] });
  };
  const o = data?.order;
  const groups = data ? [...new Set(data.items.map((i) => i.gift_group))] : [];
  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-ground/70" onClick={onClose}>
      <div className="h-full w-full max-w-xl overflow-y-auto border-s border-gold/20 bg-navy p-6" onClick={(e) => e.stopPropagation()}>
        {!o || !data ? (
          <Skeleton />
        ) : (
          <div className="space-y-6">
            <div className="flex items-start justify-between">
              <div>
                <p className="font-mono text-xl text-goldhi" dir="ltr">{o.number}</p>
                <p className="text-sm text-muted">{fmtDate(o.created_at, lang)}</p>
              </div>
              <button type="button" onClick={onClose} className="text-2xl text-muted hover:text-cream" aria-label="close">×</button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <L label={a("حالة الطلب", "Order status")}>
                <select value={o.status} onChange={(e) => void update({ status: e.target.value as OrderStatus })} className={aInput}>
                  {ORDER_STATUSES.map((s) => (
                    <option key={s} value={s}>{pick(lang, STATUS_LABELS[s].ar, STATUS_LABELS[s].en)}</option>
                  ))}
                </select>
              </L>
              <L label={a("حالة الدفع", "Payment")}>
                <select value={o.payment_status} onChange={(e) => void update({ payment_status: e.target.value as "unpaid" | "paid" | "refunded" })} className={aInput}>
                  <option value="unpaid">{a("غير مدفوع", "Unpaid")}</option>
                  <option value="paid">{a("مدفوع", "Paid")}</option>
                  <option value="refunded">{a("مسترد", "Refunded")}</option>
                </select>
              </L>
            </div>
            <p className="text-xs text-muted">{a("الإلغاء أو الإرجاع يعيد الكميات للمخزون تلقائيا.", "Cancelling or returning puts the items back in stock automatically.")}</p>
            <div className="rounded-xl bg-ground p-4 text-sm">
              <p className="font-semibold">{o.name}</p>
              <p dir="ltr" className="text-start">{o.phone} {o.email ? `· ${o.email}` : ""}</p>
              <p className="mt-2">{pick(lang, o.zone.split(" | ")[0], o.zone.split(" | ")[1] ?? o.zone)}{o.city ? `، ${o.city}` : ""}، {o.address}</p>
              {o.country && o.country !== "QA" ? (
                <p className="text-muted">{a("شحن خليجي عبر أرامكس", "GCC shipping by Aramex")} · {o.weight_kg} {a("كغ", "kg")}</p>
              ) : null}
              {o.currency && o.currency !== "QAR" && o.total_local ? <p className="mt-2">{a("المبلغ بعملة العميل", "Amount in customer currency")}: <span dir="ltr">{o.total_local} {o.currency}</span></p> : null}
              <p className="mt-2">{a("الدفع", "Payment")}: <PayChip o={o} />{o.pay_ref ? <span className="block text-xs text-muted" dir="ltr">MyFatoorah {o.pay_ref}</span> : null}</p>
              {o.payment !== "cod" && o.payment_status !== "paid" ? <PayLinkButton id={o.id} phone={o.phone} name={o.name} number={o.number} /> : null}
              {o.slot ? <p className="text-muted">{a("الوقت المفضل", "Preferred time")}: {(() => { const sl = SLOTS.find((x) => x.id === o.slot); return sl ? pick(lang, sl.ar, sl.en) : o.slot; })()}</p> : null}
              {o.notes ? <p className="mt-2 text-muted">{a("ملاحظات", "Notes")}: {o.notes}</p> : null}
              {o.gift_wrap ? <p className="mt-2 text-goldhi">{a("تغليف هدية", "Gift wrap")}: {o.gift_message || "-"}</p> : null}
              {(() => {
                const to = o.phone.startsWith("+") || o.phone.startsWith("974") ? o.phone : `974${o.phone}`;
                const msg = statusWhatsApp(o.status as OrderStatus, o.name, o.number);
                return (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {msg ? (
                      <a href={waLink(to, msg)} target="_blank" rel="noopener noreferrer" className="inline-block rounded-lg bg-[#1f8f55] px-3 py-1.5 font-semibold text-white hover:brightness-110">
                        {a("إرسال تحديث الحالة على واتساب", "Send status update on WhatsApp")}: {pick(lang, STATUS_LABELS[o.status as OrderStatus].ar, STATUS_LABELS[o.status as OrderStatus].en)}
                      </a>
                    ) : null}
                    <a href={waLink(to, a(`مرحبا ${o.name}، معك سهيل بخصوص طلبك ${o.number}.`, `Hello ${o.name}, this is Suhail about your order ${o.number}.`))} target="_blank" rel="noopener noreferrer" className="inline-block rounded-lg border border-[#1f8f55] px-3 py-1.5 text-[#4fd18b]">
                      {a("مراسلة العميل على واتساب", "Message customer on WhatsApp")}
                    </a>
                  </div>
                );
              })()}
            </div>
            <div>
              {groups.map((g) => (
                <div key={g} className="mb-3">
                  {g && g !== "trays" ? (() => {
                    const [msg, screen] = g.split(":").slice(2).join(":").split("|screen=");
                    return (
                      <div className="mb-1 text-xs text-gold">
                        <p>{a("هدية", "Gift")}: {msg || "-"} ({g.split(":")[1]})</p>
                        {screen ? <a href={screen} target="_blank" rel="noopener noreferrer" className="mt-1 inline-block rounded-lg border border-gold/40 px-2 py-1 text-goldhi underline">🎬 {a("محتوى شاشة VVIP", "VVIP screen media")}</a> : null}
                      </div>
                    );
                  })() : null}
                  <ul className="divide-y divide-gold/10 text-sm">
                    {data.items.filter((i) => i.gift_group === g).map((i) => (
                      <li key={i.id} className="flex justify-between py-2">
                        <span>
                          {pick(lang, i.name.split(" | ")[0], i.name.split(" | ")[1] ?? i.name)}
                          {i.variant_label ? <span className="text-muted"> · {pick(lang, i.variant_label.split(" | ")[0], i.variant_label.split(" | ")[1] ?? "")}</span> : null} x{i.qty}
                        </span>
                        <span className="tabular-nums">{money(i.price * i.qty, lang)}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
              <dl className="space-y-1 border-t border-gold/15 pt-3 text-sm">
                <div className="flex justify-between"><dt>{a("المجموع", "Subtotal")}</dt><dd>{money(o.subtotal, lang)}</dd></div>
                {o.discount ? <div className="flex justify-between"><dt>{a("خصم", "Discount")} ({o.discount_code})</dt><dd>- {money(o.discount, lang)}</dd></div> : null}
                {o.extras_fee ? <div className="flex justify-between"><dt>{a("تغليف", "Wrapping")}</dt><dd>{money(o.extras_fee, lang)}</dd></div> : null}
                <div className="flex justify-between"><dt>{a("توصيل", "Delivery")}</dt><dd>{money(o.delivery_fee, lang)}</dd></div>
                <div className="flex justify-between text-base font-semibold text-goldhi"><dt>{a("الإجمالي", "Total")}</dt><dd>{money(o.total, lang)}</dd></div>
              </dl>
            </div>
            <L label={a("ملاحظة داخلية", "Internal note")}>
              <textarea rows={3} value={note ?? o.admin_note} onChange={(e) => setNote(e.target.value)} className={aInput} />
            </L>
            <div className="flex gap-2">
              <Btn tone="ghost" onClick={() => void update({ admin_note: note ?? o.admin_note })}>{a("حفظ الملاحظة", "Save note")}</Btn>
              <Link to="/admin/invoice/$number" params={{ number: o.number }} target="_blank" className="rounded-lg border border-gold/30 px-4 py-2 text-sm hover:border-gold">
                {a("طباعة الفاتورة", "Print invoice")}
              </Link>
            </div>
            <div>
              <p className="mb-2 text-xs text-muted">{a("سجل الطلب", "History")}</p>
              <ul className="space-y-1 text-xs text-muted">
                {data.events.map((e, i) => (
                  <li key={i}>{fmtDate(e.at, lang)} · <StatusPill s={e.status} /> · {e.by_name === "customer" ? a("العميل", "Customer") : e.by_name}</li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// ---------------- Products ----------------
type VDraft = { id?: number; label_ar: string; label_en: string; price: number; compare_at: number | null; stock: number; sku: string; active: boolean };
type PDraft = {
  id?: number; slug: string; category: "honey" | "beauty" | "special"; name_ar: string; name_en: string; desc_ar: string; desc_en: string;
  image: string; gallery: string[]; tags: string; featured: boolean; active: boolean; sort: number; variants: VDraft[];
};

function toDraft(p?: Product): PDraft {
  if (!p) return { slug: "", category: "honey", name_ar: "", name_en: "", desc_ar: "", desc_en: "", image: "", gallery: [], tags: "", featured: false, active: true, sort: 100, variants: [{ label_ar: "250 غ", label_en: "250 g", price: 0, compare_at: null, stock: 0, sku: "", active: true }] };
  return {
    id: p.id, slug: p.slug, category: p.category, name_ar: p.name_ar, name_en: p.name_en, desc_ar: p.desc_ar, desc_en: p.desc_en, image: p.image, gallery: (p.gallery ?? "").split("\n").filter(Boolean),
    tags: p.tags, featured: !!p.featured, active: !!p.active, sort: p.sort,
    variants: p.variants.map((v) => ({ id: v.id, label_ar: v.label_ar, label_en: v.label_en, price: v.price, compare_at: v.compare_at, stock: v.stock, sku: v.sku ?? "", active: !!v.active })),
  };
}

export function ProductsTab() {
  const a = useA();
  const lang = useLang();
  const { data, refetch } = useQuery({ queryKey: ["products"], queryFn: () => adminProducts() });
  const [edit, setEdit] = useState<PDraft | null>(null);
  const [cat, setCat] = useState<"all" | PDraft["category"]>("all");
  const soonQ = useQuery({ queryKey: ["coming-soon"], queryFn: () => adminGetComingSoon() });
  // drag-and-drop ordering: changes stay local until "Save order"
  const [order, setOrder] = useState<Record<string, number[]>>({});
  const [dragId, setDragId] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState("");
  const dirty = Object.keys(order).length > 0;
  const sorted = (catId: string) => {
    const list = (data ?? []).filter((p) => p.category === catId);
    const ids = order[catId];
    if (!ids) return list;
    const byId = new Map(list.map((p) => [p.id, p]));
    return ids.map((id) => byId.get(id)).filter((p): p is (typeof list)[number] => !!p);
  };
  const startDrag = (e: React.PointerEvent, catId: string, id: number) => {
    e.preventDefault();
    setDragId(id);
    setSavedMsg("");
    const move = (ev: PointerEvent) => {
      const el = document.elementFromPoint(ev.clientX, ev.clientY)?.closest("[data-pid]") as HTMLElement | null;
      if (!el || el.dataset.cat !== catId) return;
      const over = Number(el.dataset.pid);
      if (over === id) return;
      setOrder((o) => {
        const ids = (o[catId] ?? sorted(catId).map((p) => p.id)).slice();
        const from = ids.indexOf(id);
        const to = ids.indexOf(over);
        if (from < 0 || to < 0) return o;
        ids.splice(from, 1);
        ids.splice(to, 0, id);
        return { ...o, [catId]: ids };
      });
    };
    const end = () => {
      setDragId(null);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", end);
      window.removeEventListener("pointercancel", end);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", end);
    window.addEventListener("pointercancel", end);
  };
  const saveOrder = async () => {
    setSaving(true);
    for (const ids of Object.values(order)) await adminReorderProducts({ data: { ids } }).catch(() => null);
    await refetch();
    setOrder({});
    setSaving(false);
    setSavedMsg(a("تم حفظ الترتيب ✓", "Order saved ✓"));
  };
  if (edit) return <ProductEditor draft={{ ...edit, category: edit.id ? edit.category : cat === "all" ? edit.category : cat }} onClose={async () => { setEdit(null); await refetch(); }} />;
  const groups = CATEGORIES.filter((c) => cat === "all" || c.id === cat).map((c) => ({ c, items: sorted(c.id) }));
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <Btn onClick={() => setEdit(toDraft())}>{a("+ منتج جديد", "+ New product")}</Btn>
        <span className="text-xs text-muted">{a("لتغيير الترتيب: اسحب المنتج من المقبض ⠿ ثم اضغط «حفظ الترتيب»", "To reorder: drag a product by its ⠿ handle, then press “Save order”")}</span>
        <div className="flex flex-wrap gap-1.5 rounded-xl border border-gold/15 bg-navy p-1">
          {([["all", a("الكل", "All")], ...CATEGORIES.map((c) => [c.id, pick(lang, c.ar, c.en)])] as [typeof cat, string][]).map(([id, label]) => (
            <button key={id} type="button" onClick={() => setCat(id)} className={`rounded-lg px-3 py-1.5 text-sm ${cat === id ? "bg-gold font-semibold text-ground" : "text-cream/80 hover:text-goldhi"}`}>
              {label}
              {data ? <span className="ms-1.5 opacity-70">({id === "all" ? data.length : data.filter((p) => p.category === id).length})</span> : null}
            </button>
          ))}
        </div>
      </div>
      {cat === "all" ? <HomeTilesAdmin /> : null}
      {cat === "all" ? <VipBoxesAdmin /> : null}
      {!data ? (
        <Skeleton />
      ) : (
        groups.map(({ c, items }) => (
        <section key={c.id} className="space-y-3">
          <div className="flex flex-wrap items-center gap-3">
            <h3 className="font-display text-xl text-goldhi">{pick(lang, c.ar, c.en)} <span className="text-sm text-muted">({items.length})</span></h3>
            {soonQ.data ? (
              <button
                type="button"
                onClick={async () => {
                  const soon = !soonQ.data.includes(c.id);
                  await adminSetComingSoon({ data: { category: c.id, soon } });
                  await soonQ.refetch();
                }}
                className={`rounded-full px-3 py-1 text-xs font-semibold ${soonQ.data.includes(c.id) ? "bg-gold/20 text-goldhi" : "bg-emerald-400/15 text-emerald-200"}`}
                title={a("اضغط للتبديل", "Tap to switch")}
              >
                {soonQ.data.includes(c.id) ? a("قريبًا · مخفي من الطلب (اضغط للإظهار)", "Coming soon · not orderable (tap to show)") : a("ظاهر في المتجر (اضغط ليصبح قريبًا)", "Live in the store (tap for coming soon)")}
              </button>
            ) : null}
          </div>
          {items.length ? (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {items.map((p, idx) => (
            <div key={p.id} data-pid={p.id} data-cat={c.id} className={`relative transition ${dragId === p.id ? "z-10 scale-[1.03] opacity-80 shadow-2xl ring-2 ring-gold rounded-2xl" : ""}`}>
            <span className="absolute start-2 top-2 z-[1] grid h-6 min-w-6 place-items-center rounded-full bg-gold/90 px-1.5 text-[11px] font-bold text-ground">{idx + 1}</span>
            <button type="button" onClick={() => dragId === null && setEdit(toDraft(p))} className={`flex w-full gap-3 rounded-2xl border border-gold/15 bg-navy p-3 pe-14 text-start hover:border-gold/50 ${p.active ? "" : "opacity-50"}`}>
              <img src={p.image || "/assets/icons/comb.png"} alt="" width={72} height={72} className="h-18 w-18 shrink-0 rounded-xl bg-blush object-cover" />
              <div className="min-w-0">
                <p className="truncate font-semibold">{pick(lang, p.name_ar, p.name_en)}</p>
                <p className="text-xs text-muted">
                  {pick(lang, CATEGORIES.find((c) => c.id === p.category)?.ar ?? "", CATEGORIES.find((c) => c.id === p.category)?.en ?? "")}
                  {p.featured ? ` · ${a("مميز", "Featured")}` : ""}
                  {p.active ? "" : ` · ${a("مخفي", "Hidden")}`}
                </p>
                <p className="mt-1 text-xs text-muted">
                  {p.variants.filter((v) => v.active).map((v, i) => (<span key={v.id ?? i} className="me-2 inline-block"><bdi>{pick(lang, v.label_ar, v.label_en)}</bdi>{a(": متوفر ", ": ")}<bdi>{v.stock}</bdi>{lang === "en" ? " in stock" : ""}</span>))}
                </p>
              </div>
            </button>
            <span
              role="button"
              aria-label={a("اسحب لتغيير الترتيب", "Drag to reorder")}
              title={a("اسحب لتغيير الترتيب", "Drag to reorder")}
              onPointerDown={(e) => startDrag(e, c.id, p.id)}
              style={{ touchAction: "none" }}
              className="absolute end-2 top-1/2 grid h-12 w-10 -translate-y-1/2 cursor-grab select-none place-items-center rounded-xl border border-gold/25 text-xl text-goldhi hover:bg-gold/10 active:cursor-grabbing"
            >
              ⠿
            </span>
            </div>
          ))}
        </div>
          ) : <Empty text={a("لا توجد منتجات في هذا التصنيف", "No products in this category")} />}
        </section>
        ))
      )}
      {dirty || savedMsg ? (
        <div className="sticky bottom-3 z-20 flex flex-wrap items-center gap-3 rounded-2xl border border-gold/40 bg-ground/95 p-3 shadow-2xl backdrop-blur">
          {dirty ? (
            <>
              <span className="text-sm text-cream">{a("غيّرت ترتيب المنتجات، لم يُحفظ بعد.", "You changed the order. Not saved yet.")}</span>
              <div className="ms-auto flex gap-2">
                <button type="button" disabled={saving} onClick={() => setOrder({})} className="rounded-xl border border-gold/30 px-4 py-2.5 text-sm text-cream hover:bg-gold/10">{a("إلغاء", "Cancel")}</button>
                <Btn onClick={() => void saveOrder()} disabled={saving}>{saving ? a("جار الحفظ...", "Saving...") : a("حفظ الترتيب", "Save order")}</Btn>
              </div>
            </>
          ) : (
            <span className="text-sm text-emerald-200">{savedMsg}</span>
          )}
        </div>
      ) : null}
    </div>
  );
}

/** Which tiles show under "Shop by category" on the homepage. */
function HomeTilesAdmin() {
  const a = useA();
  const lang = useLang();
  const { data, refetch } = useQuery({ queryKey: ["settings"], queryFn: () => adminGetSettings() });
  const [busy, setBusy] = useState<string | null>(null);
  if (!data) return null;
  const hidden = ((data as { homeHidden?: string[] }).homeHidden ?? []) as string[];
  const tiles = [...CATEGORIES.map((c) => ({ id: c.id as string, label: pick(lang, c.ar, c.en) })), { id: "vip", label: pick(lang, VIP_TILE.ar, VIP_TILE.en) }];
  return (
    <section className="space-y-3 rounded-2xl border border-gold/25 bg-navy p-4">
      <div>
        <h3 className="font-display text-xl text-goldhi">{a("تسوق حسب التصنيف (الصفحة الرئيسية)", "Shop by category (homepage)")}</h3>
        <p className="text-xs text-muted">{a("اختر أي البطاقات تظهر في قسم «تسوق حسب التصنيف». الإخفاء هنا لا يحذف المنتجات ولا يوقف بيعها.", "Choose which tiles show in “Shop by category”. Hiding here does not delete or stop selling anything.")}</p>
      </div>
      <div className="flex flex-wrap gap-2">
        {tiles.map((t) => {
          const on = !hidden.includes(t.id);
          return (
            <button
              key={t.id}
              type="button"
              disabled={busy !== null}
              onClick={async () => {
                setBusy(t.id);
                await adminSetHomeTile({ data: { id: t.id as "honey" | "beauty" | "special" | "vip", hidden: on } }).catch(() => null);
                await refetch();
                setBusy(null);
              }}
              className={`flex items-center gap-2 rounded-full border px-4 py-2 text-sm transition ${on ? "border-emerald-400/40 bg-emerald-400/10 text-emerald-100" : "border-gold/20 text-muted line-through"}`}
            >
              <span aria-hidden>{busy === t.id ? "…" : on ? "👁" : "🚫"}</span>
              {t.label}
              <span className="text-xs opacity-75">{on ? a("ظاهر", "Shown") : a("مخفي", "Hidden")}</span>
            </button>
          );
        })}
      </div>
    </section>
  );
}

/** The two VIP gift boxes, edited here like products: price, name, description, shown or hidden. */
function VipBoxesAdmin() {
  const a = useA();
  const { data, refetch } = useQuery({ queryKey: ["settings"], queryFn: () => adminGetSettings() });
  const [open, setOpen] = useState<VipId | null>(null);
  const [f, setF] = useState<{ price: number; hidden: boolean; contents: string[] } & VipBoxText>({ price: 0, hidden: false, contents: ["", "", "", ""], ...VIP_DEFAULTS.vip });
  const prodQ = useQuery({ queryKey: ["products"], queryFn: () => adminProducts() });
  const honeys = (prodQ.data ?? []).filter((p) => p.category === "honey" && p.active);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const gv: GiftVip = (data as { giftVip?: GiftVip } | undefined)?.giftVip ?? { vip: 0, vvip: 0 };
  const info = (id: VipId) => ({ ...VIP_DEFAULTS[id], ...Object.fromEntries(Object.entries(gv.text?.[id] ?? {}).filter(([, v]) => v)) }) as VipBoxText;
  const edit = (id: VipId) => {
    setMsg("");
    setOpen(id);
    const c = id === "vip" || id === "vvip" ? gv.contents?.[id] ?? [] : [];
    setF({ price: (gv[id] as number | undefined) ?? 0, hidden: !!gv.hidden?.[id], contents: [0, 1, 2, 3].map((i) => c[i] ?? ""), ...info(id) });
  };
  const save = async () => {
    if (!open) return;
    setBusy(true);
    const next: GiftVip = {
      ...gv,
      [open]: Math.max(0, Number(f.price) || 0),
      text: { ...(gv.text ?? {}), [open]: { name_ar: f.name_ar.trim(), name_en: f.name_en.trim(), sub_ar: f.sub_ar.trim(), sub_en: f.sub_en.trim() } },
      hidden: { ...(gv.hidden ?? {}), [open]: f.hidden },
      contents: open === "vip" || open === "vvip" ? { ...(gv.contents ?? {}), [open]: f.contents.filter(Boolean) } : gv.contents,
    };
    if ((open === "vip" || open === "vvip") && (f.contents.filter(Boolean).length !== 4 || new Set(f.contents).size !== 4)) {
      setBusy(false);
      return setMsg(a("اختر 4 أنواع مختلفة من العسل للصندوق", "Choose 4 different honeys for the box"));
    }
    const r = await adminSaveGiftVip({ data: next }).catch(() => null);
    setBusy(false);
    if (!r?.ok) return setMsg(a("تعذر الحفظ", "Could not save"));
    await refetch();
    setMsg(a("تم الحفظ ✓", "Saved ✓"));
  };
  if (!data) return null;
  return (
    <section className="space-y-3 rounded-2xl border border-gold/25 bg-gold/5 p-4">
      <div className="flex flex-wrap items-center gap-2">
        <h3 className="font-display text-xl text-goldhi">{a("صناديق هدايا VIP", "VIP gift boxes")}</h3>
        <a href="/vip-gifts" target="_blank" rel="noreferrer" className="text-xs text-muted underline">{a("عرض الصفحة", "View page")}</a>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        {VIP_IDS.map((id) => {
          const t = info(id);
          const price = (gv[id] as number | undefined) ?? 0;
          const custom = id.endsWith("_custom");
          const off = !(price > 0) || gv.hidden?.[id];
          return (
            <button key={id} type="button" onClick={() => edit(id)} className={`flex gap-3 rounded-2xl border bg-navy p-3 text-start hover:border-gold/60 ${open === id ? "border-gold" : "border-gold/15"} ${off ? "opacity-60" : ""}`}>
              <img src={`/assets/gift/${vipKind(id)}.jpg`} alt="" width={72} height={72} className="h-18 w-18 shrink-0 rounded-xl object-cover" />
              <div className="min-w-0">
                <p className="truncate font-semibold">{t.name_ar} <span className="text-xs text-muted">· {custom ? a("اختيار العميل", "Customer picks") : a("سعر ثابت", "Set price")}</span></p>
                <p className="text-xs text-muted">{price > 0 ? (custom ? `${a("الصندوق", "Box")} ${price} ${a("ر.ق + سعر العسل", "QAR + honey")}` : `${price} ${a("ر.ق · سعر ثابت · 4 علب 250 غ", "QAR · set price · 4 × 250 g")}`) : a("بدون سعر · مخفي", "No price · hidden")}{gv.hidden?.[id] ? ` · ${a("مخفي", "Hidden")}` : ""}</p>
                <p className="mt-1 line-clamp-2 text-xs text-cream/70">{t.sub_ar}</p>
              </div>
            </button>
          );
        })}
      </div>
      {open ? (
        <div className="space-y-3 rounded-2xl border border-gold/20 bg-navy p-4">
          <p className="font-semibold text-goldhi">{a("تعديل", "Edit")} {info(open).name_ar}</p>
          <div className="grid gap-3 sm:grid-cols-2">
            <L label={a("الاسم بالعربي", "Name (Arabic)")}><input value={f.name_ar} maxLength={80} onChange={(e) => setF({ ...f, name_ar: e.target.value })} className={aInput} /></L>
            <L label={a("الاسم بالإنجليزي", "Name (English)")}><input value={f.name_en} maxLength={80} dir="ltr" onChange={(e) => setF({ ...f, name_en: e.target.value })} className={aInput} /></L>
            <L label={a("الوصف بالعربي", "Description (Arabic)")}><textarea rows={3} value={f.sub_ar} maxLength={300} onChange={(e) => setF({ ...f, sub_ar: e.target.value })} className={aInput} /></L>
            <L label={a("الوصف بالإنجليزي", "Description (English)")}><textarea rows={3} value={f.sub_en} maxLength={300} dir="ltr" onChange={(e) => setF({ ...f, sub_en: e.target.value })} className={aInput} /></L>
            <L label={open.endsWith("_custom") ? a("سعر الصندوق فقط (العسل يحسب فوقه)", "Box price only (honey is added on top)") : a("السعر الثابت (ر.ق)", "Set price (QAR)")}><input type="number" min={0} value={f.price} onChange={(e) => setF({ ...f, price: Number(e.target.value) })} className={aInput} /></L>
            <label className="flex items-center gap-2 self-end pb-3 text-sm text-cream">
              <input type="checkbox" checked={!f.hidden} onChange={(e) => setF({ ...f, hidden: !e.target.checked })} className="h-4 w-4 accent-[#c9a24a]" />
              {a("ظاهر في المتجر", "Shown in the store")}
            </label>
          </div>
          {open === "vip" || open === "vvip" ? <div>
            <p className="mb-2 text-sm font-semibold text-cream">{a("محتويات الصندوق (ثابتة، العميل لا يغيرها)", "Box contents (fixed, the customer cannot change them)")}</p>
            <div className="grid gap-3 sm:grid-cols-2">
              {[0, 1, 2, 3].map((i) => (
                <L key={i} label={`${a("العلبة", "Jar")} ${i + 1} · 250 ${a("غ", "g")}`}>
                  <select value={f.contents[i]} onChange={(e) => setF({ ...f, contents: f.contents.map((x, k) => (k === i ? e.target.value : x)) })} className={aInput}>
                    <option value="">{a("اختر العسل", "Choose honey")}</option>
                    {honeys.map((p) => {
                      const v = p.variants.find((x) => /^\s*250\s*g/i.test(x.label_en) && x.active);
                      const taken = f.contents.some((c, k) => k !== i && c === p.slug);
                      return (
                        <option key={p.slug} value={p.slug} disabled={taken || !v}>
                          {p.name_ar}{!v ? ` (${a("لا يوجد 250 غ", "no 250 g")})` : v.stock <= 0 ? ` (${a("نفد", "out of stock")})` : ` (${a("متوفر", "in stock")} ${v.stock})`}
                        </option>
                      );
                    })}
                  </select>
                </L>
              ))}
            </div>
          </div> : null}
          <p className="text-xs text-muted">{a("السعر 0 يخفي الصندوق. إذا نفد أحد الأنواع الأربعة يظهر الصندوق «غير متوفر حاليا» حتى تضيف كمية أو تغير النوع. الطلب يخصم علبة 250 غ من كل نوع.", "A price of 0 hides the box. If any of the four runs out, the box shows as unavailable until you add stock or swap it. Each order takes one 250 g jar of each.")}</p>
          <div className="flex flex-wrap items-center gap-2">
            <Btn onClick={() => void save()} disabled={busy}>{busy ? a("جار الحفظ...", "Saving...") : a("حفظ الصندوق", "Save box")}</Btn>
            <button type="button" onClick={() => setOpen(null)} className="rounded-xl border border-gold/30 px-4 py-2.5 text-sm text-cream hover:bg-gold/10">{a("إغلاق", "Close")}</button>
            {msg ? <span className="text-sm text-emerald-200">{msg}</span> : null}
          </div>
        </div>
      ) : null}
    </section>
  );
}

/** Ready-made WhatsApp text for each order status, sent by the shop from its own WhatsApp. */
function statusWhatsApp(st: OrderStatus, name: string, number: string): string {
  const link = `https://suhailhoneys.com/order/${number}`;
  const hi = `مرحبا ${name}،`;
  switch (st) {
    case "new":
    case "confirmed":
      return `${hi} شكرا لطلبك من سهيل للعسل 🍯\nتم تأكيد طلبك رقم ${number}، وسنبدأ تجهيزه الآن.\nتفاصيل الطلب: ${link}`;
    case "preparing":
      return `${hi} طلبك رقم ${number} من سهيل قيد التجهيز الآن، وسنخبرك حين يخرج للتوصيل.`;
    case "out_for_delivery":
      return `${hi} طلبك رقم ${number} من سهيل خرج مع المندوب وفي طريقه إليك 🚚\nسيتواصل معك المندوب قبل الوصول.`;
    case "delivered":
      return `${hi} تم توصيل طلبك رقم ${number}. نتمنى أن يعجبك عسل سهيل 🌿\nيسعدنا رأيك، ولأي ملاحظة نحن هنا.`;
    case "cancelled":
      return `${hi} تم إلغاء طلبك رقم ${number} من سهيل. لأي استفسار تواصل معنا هنا.`;
    default:
      return "";
  }
}

function ProductEditor({ draft, onClose }: { draft: PDraft; onClose: () => Promise<void> }) {
  const a = useA();
  const [d, setD] = useState<PDraft>(draft);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const set = <K extends keyof PDraft>(k: K, v: PDraft[K]) => setD((x) => ({ ...x, [k]: v }));
  const setV = (i: number, patch: Partial<VDraft>) => setD((x) => ({ ...x, variants: x.variants.map((v, j) => (j === i ? { ...v, ...patch } : v)) }));

  async function upload(file: File, toGallery = false) {
    setUploading(true);
    setErr("");
    try {
      const form = new FormData();
      form.append("file", file);
      const r = await fetch("/api/admin/upload", { method: "POST", body: form });
      const j = (await r.json()) as { ok: boolean; url?: string; error?: string };
      if (j.ok && j.url) {
        if (toGallery) setD((x) => ({ ...x, gallery: [...x.gallery, j.url!].slice(0, 8) }));
        else set("image", j.url);
      }
      else setErr(j.error === "too_big" ? a("الصورة أكبر من 5 ميغا", "Image is over 5 MB") : a("تعذر رفع الصورة", "Upload failed"));
    } catch {
      setErr(a("تعذر رفع الصورة", "Upload failed"));
    } finally {
      setUploading(false);
    }
  }

  async function save() {
    setBusy(true);
    setErr("");
    try {
      const r = await adminSaveProduct({ data: { ...d, gallery: d.gallery.join("\n"), slug: d.slug || d.name_en.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") } });
      if (!r.ok) setErr(r.error === "slug_taken" ? a("الرابط مستخدم لمنتج آخر", "That URL name is used by another product") : a("تعذر الحفظ", "Could not save"));
      else await onClose();
    } catch {
      setErr(a("تأكد من تعبئة الحقول (الرابط بأحرف إنجليزية صغيرة وأرقام وشرطة فقط)", "Check the fields (URL name: lowercase letters, numbers and hyphens)"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-gold">{d.id ? a("تعديل منتج", "Edit product") : a("منتج جديد", "New product")}</h2>
        <Btn tone="ghost" onClick={() => void onClose()}>{a("رجوع", "Back")}</Btn>
      </div>
      <div className="grid gap-5 lg:grid-cols-[260px_1fr]">
        <div className="space-y-3">
          <img src={d.image || "/assets/icons/comb.png"} alt="" width={260} height={260} className="aspect-square w-full rounded-2xl bg-blush object-cover" />
          <label className="block cursor-pointer rounded-lg border border-dashed border-gold/40 px-3 py-2 text-center text-sm hover:border-gold">
            {uploading ? a("جار الرفع...", "Uploading...") : a("رفع صورة جديدة", "Upload new image")}
            <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={(e) => e.target.files?.[0] && void upload(e.target.files[0])} />
          </label>
          <div>
            <p className="mb-2 text-xs text-muted">{a("صور إضافية (تظهر بعد الصورة الرئيسية)", "Extra photos (shown after the main photo)")}</p>
            <div className="grid grid-cols-3 gap-2">
              {d.gallery.map((g, i) => (
                <div key={g + i} className="relative">
                  <img src={g} alt="" width={80} height={80} className="aspect-square w-full rounded-lg bg-blush object-cover" />
                  <button type="button" onClick={() => setD((x) => ({ ...x, gallery: x.gallery.filter((_, j) => j !== i) }))} aria-label={a("حذف الصورة", "Remove photo")} className="absolute end-1 top-1 grid h-6 w-6 place-items-center rounded-full bg-ground/85 text-xs">×</button>
                  {i > 0 ? (
                    <button type="button" onClick={() => setD((x) => { const g2 = [...x.gallery]; [g2[i - 1], g2[i]] = [g2[i], g2[i - 1]]; return { ...x, gallery: g2 }; })} aria-label={a("تقديم", "Move earlier")} className="absolute bottom-1 start-1 grid h-6 w-6 place-items-center rounded-full bg-ground/85 text-xs">↑</button>
                  ) : null}
                </div>
              ))}
              {d.gallery.length < 8 ? (
                <label className="grid aspect-square cursor-pointer place-items-center rounded-lg border border-dashed border-gold/40 text-2xl text-gold hover:border-gold" aria-label={a("إضافة صورة", "Add photo")}>
                  +
                  <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={(e) => e.target.files?.[0] && void upload(e.target.files[0], true)} />
                </label>
              ) : null}
            </div>
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <L label={a("الاسم بالعربية", "Name (Arabic)")}><input value={d.name_ar} onChange={(e) => set("name_ar", e.target.value)} className={aInput} /></L>
          <L label={a("الاسم بالإنجليزية", "Name (English)")}><input dir="ltr" value={d.name_en} onChange={(e) => set("name_en", e.target.value)} className={aInput} /></L>
          <L label={a("التصنيف", "Category")}>
            <select value={d.category} onChange={(e) => set("category", e.target.value as PDraft["category"])} className={aInput}>
              {CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.ar} | {c.en}</option>)}
            </select>
          </L>
          <L label={a("الرابط (إنجليزي)", "URL name")}><input dir="ltr" value={d.slug} onChange={(e) => set("slug", e.target.value)} placeholder="sidr-honey" className={aInput} /></L>
          <L label={a("الوصف بالعربية", "Description (Arabic)")}><textarea rows={4} value={d.desc_ar} onChange={(e) => set("desc_ar", e.target.value)} className={aInput} /></L>
          <L label={a("الوصف بالإنجليزية", "Description (English)")}><textarea dir="ltr" rows={4} value={d.desc_en} onChange={(e) => set("desc_en", e.target.value)} className={aInput} /></L>
          <L label={a("وسوم الاختبار (مثل strong,thick,gift)", "Quiz tags (e.g. strong,thick,gift)")}><input dir="ltr" value={d.tags} onChange={(e) => set("tags", e.target.value)} className={aInput} /></L>
          <L label={a("الترتيب", "Sort order")}><input type="number" value={d.sort} onChange={(e) => set("sort", Number(e.target.value))} className={aInput} /></L>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={d.featured} onChange={(e) => set("featured", e.target.checked)} /> {a("يظهر في مختارات سهيل", "Show in Suhail picks")}</label>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={d.active} onChange={(e) => set("active", e.target.checked)} /> {a("ظاهر في المتجر", "Visible in store")}</label>
        </div>
      </div>
      <Card title={a("الأحجام والأسعار والمخزون", "Sizes, prices and stock")}>
        <div className="space-y-3">
          {d.variants.map((v, i) => (
            <div key={i} className="grid grid-cols-2 gap-2 rounded-xl bg-ground p-3 sm:grid-cols-7">
              <L label={a("الحجم عربي", "Size AR")}><input value={v.label_ar} onChange={(e) => setV(i, { label_ar: e.target.value })} className={aInput} /></L>
              <L label={a("الحجم إنجليزي", "Size EN")}><input dir="ltr" value={v.label_en} onChange={(e) => setV(i, { label_en: e.target.value })} className={aInput} /></L>
              <L label={a("السعر", "Price")}><input type="number" min={0} value={v.price} onChange={(e) => setV(i, { price: Number(e.target.value) })} className={aInput} /></L>
              <L label={a("السعر قبل الخصم", "Was price")}><input type="number" min={0} value={v.compare_at ?? ""} onChange={(e) => setV(i, { compare_at: e.target.value ? Number(e.target.value) : null })} className={aInput} /></L>
              <L label={a("المخزون", "Stock")}><input type="number" min={0} value={v.stock} onChange={(e) => setV(i, { stock: Number(e.target.value) })} className={aInput} /></L>
              <L label="SKU"><input dir="ltr" value={v.sku} onChange={(e) => setV(i, { sku: e.target.value })} className={aInput} /></L>
              <label className="flex items-end gap-2 pb-2 text-xs"><input type="checkbox" checked={v.active} onChange={(e) => setV(i, { active: e.target.checked })} /> {a("مفعل", "Active")}</label>
            </div>
          ))}
          <Btn tone="ghost" onClick={() => setD((x) => ({ ...x, variants: [...x.variants, { label_ar: "", label_en: "", price: 0, compare_at: null, stock: 0, sku: "", active: true }] }))}>
            {a("+ حجم آخر", "+ Another size")}
          </Btn>
        </div>
      </Card>
      {err ? <p className="text-sm text-red-300">{err}</p> : null}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Btn onClick={() => void save()} disabled={busy}>{busy ? a("جار الحفظ...", "Saving...") : a("حفظ المنتج", "Save product")}</Btn>
        {d.id ? (
          <button
            type="button"
            disabled={busy}
            onClick={async () => {
              const name = d.name_ar || d.name_en;
              if (!window.confirm(a(`حذف «${name}» نهائيا؟ لن يظهر في المتجر ولا في لوحة التحكم، ولا يمكن التراجع.`, `Delete "${name}" for good? It leaves the store and this panel, and cannot be undone.`))) return;
              setBusy(true);
              setErr("");
              const r = await adminDeleteProduct({ data: { id: d.id! } }).catch(() => null);
              setBusy(false);
              if (!r?.ok) return setErr(a("تعذر الحذف. الحذف متاح لصاحب المتجر فقط.", "Could not delete. Only the owner can delete products."));
              await onClose();
            }}
            className="rounded-xl border border-red-400/50 px-4 py-2.5 text-sm text-red-200 hover:bg-red-400/10 disabled:opacity-50"
          >
            🗑 {a("حذف المنتج", "Delete product")}
          </button>
        ) : null}
      </div>
    </div>
  );
}

// ---------------- Stock ----------------
export function StockTab() {
  const a = useA();
  const lang = useLang();
  const qc = useQueryClient();
  const { data } = useQuery({ queryKey: ["products"], queryFn: () => adminProducts() });
  const moves = useQuery({ queryKey: ["moves"], queryFn: () => adminStockMoves() });
  const [amounts, setAmounts] = useState<Record<number, string>>({});
  const [reason, setReason] = useState<"restock" | "damage" | "count" | "return" | "other">("restock");
  const adjust = async (variantId: number, sign: 1 | -1) => {
    const n = Math.abs(Number(amounts[variantId] || "0"));
    if (!n) return;
    await adminAdjustStock({ data: { variantId, delta: sign * n, reason } });
    setAmounts((m) => ({ ...m, [variantId]: "" }));
    void qc.invalidateQueries({ queryKey: ["products"] });
    void qc.invalidateQueries({ queryKey: ["moves"] });
    void qc.invalidateQueries({ queryKey: ["dash"] });
  };
  const reasons = { restock: a("توريد جديد", "Restock"), damage: a("تالف", "Damaged"), count: a("جرد", "Stock count"), return: a("مرتجع", "Return"), other: a("أخرى", "Other") };
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-3 text-sm">
        <span className="text-muted">{a("سبب التعديل", "Reason")}</span>
        <select value={reason} onChange={(e) => setReason(e.target.value as typeof reason)} className={`${aInput} w-auto`}>
          {Object.entries(reasons).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
        {data ? (
          <Btn
            tone="ghost"
            onClick={() =>
              downloadCsv("stock.csv", [["product", "size", "sku", "price", "stock"], ...data.flatMap((p) => p.variants.map((v) => [p.name_en, v.label_en, v.sku ?? "", v.price, v.stock]))])
            }
          >
            {a("تصدير المخزون", "Export stock")}
          </Btn>
        ) : null}
      </div>
      {!data ? (
        <Skeleton />
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-gold/15">
          <table className="w-full text-sm md:min-w-[640px]">
            <thead className="bg-navy text-muted">
              <tr>
                <th className="p-3 text-start">{a("المنتج", "Product")}</th>
                <th className="hidden p-3 text-start md:table-cell">{a("الحجم", "Size")}</th>
                <th className="p-2 text-start md:p-3">{a("المتوفر", "In stock")}</th>
                <th className="p-3 text-start">{a("تعديل", "Adjust")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gold/10">
              {CATEGORIES.flatMap((c) => [
                <tr key={`cat-${c.id}`} className="bg-ground/60">
                  <td colSpan={4} className="p-2 font-display text-base text-goldhi md:p-3">{pick(lang, c.ar, c.en)}</td>
                </tr>,
                ...data.filter((p) => p.category === c.id && p.active).flatMap((p) =>
                p.variants.filter((v) => v.active).map((v) => (
                  <tr key={v.id}>
                    <td className="p-2 md:p-3">
                      {pick(lang, p.name_ar, p.name_en)}
                      <span className="block text-xs text-muted md:hidden">{pick(lang, v.label_ar, v.label_en)}</span>
                    </td>
                    <td className="hidden p-3 text-muted md:table-cell">{pick(lang, v.label_ar, v.label_en)}</td>
                    <td className={`p-2 text-center font-semibold tabular-nums md:p-3 md:text-start ${v.stock === 0 ? "text-red-300" : v.stock <= 5 ? "text-goldhi" : ""}`}>{v.stock}</td>
                    <td className="p-2 md:p-3">
                      <div className="flex items-center gap-1.5 md:gap-2">
                        <input type="number" inputMode="numeric" min={0} value={amounts[v.id] ?? ""} onChange={(e) => setAmounts((m) => ({ ...m, [v.id]: e.target.value }))} className={`${aInput} w-14 px-2 md:w-20`} placeholder="0" aria-label={a("الكمية", "Quantity")} />
                        <button type="button" onClick={() => void adjust(v.id, 1)} aria-label={a("إضافة للمخزون", "Add to stock")} className="rounded-lg bg-emerald-400/15 px-2.5 py-1.5 text-emerald-200 md:px-3">+</button>
                        <button type="button" onClick={() => void adjust(v.id, -1)} aria-label={a("خصم من المخزون", "Remove from stock")} className="rounded-lg bg-red-400/15 px-2.5 py-1.5 text-red-200 md:px-3">-</button>
                      </div>
                    </td>
                  </tr>
                )),
              )])}
            </tbody>
          </table>
        </div>
      )}
      <Card title={a("سجل حركة المخزون", "Stock history")}>
        {!moves.data ? (
          <Skeleton />
        ) : !moves.data.length ? (
          <Empty text={a("لا توجد حركات بعد", "No movements yet")} />
        ) : (
          <ul className="max-h-96 space-y-1 overflow-y-auto text-xs">
            {moves.data.map((m) => (
              <li key={m.id} className="flex flex-wrap gap-x-3 border-b border-gold/10 py-1.5">
                <span className="text-muted">{fmtDate(m.at, lang)}</span>
                <span>{m.name_ar} · {m.label_ar}</span>
                <span className={m.delta > 0 ? "text-emerald-300" : "text-red-300"}>{m.delta > 0 ? `+${m.delta}` : m.delta}</span>
                <span className="text-muted">{m.reason} {m.ref}</span>
                <span className="text-muted">{m.by_name}</span>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}

// ---------------- Customers ----------------
export function CustomersTab() {
  const a = useA();
  const lang = useLang();
  const { data } = useQuery({ queryKey: ["customers"], queryFn: () => adminCustomers() });
  if (!data) return <Skeleton />;
  return (
    <div className="space-y-6">
      <Card
        title={a(`قائمة البريد (${data.subscribers.length})`, `Email list (${data.subscribers.length})`)}
        actions={<Btn tone="ghost" onClick={() => downloadCsv("subscribers.csv", [["email", "source", "welcome_code", "date"], ...data.subscribers.map((s) => [s.email, s.source, s.code, s.created_at])])}>{a("تصدير CSV", "Export CSV")}</Btn>}
      >
        <p className="mb-3 text-xs text-muted">{a("تشمل المشتركين من نافذة خصم 10% ومن أسفل الموقع. صدّر القائمة لاستخدامها في برنامج الرسائل البريدية.", "Includes sign-ups from the 10% pop-up and the footer. Export it to use in your email tool.")}</p>
        {data.subscribers.length ? (
          <ul className="max-h-72 space-y-1 overflow-y-auto text-sm">
            {data.subscribers.map((s) => (
              <li key={s.email} className="flex flex-wrap justify-between gap-2 border-b border-gold/10 py-1.5">
                <span dir="ltr">{s.email}</span>
                <span className="text-xs text-muted">{s.source === "welcome" ? a("خصم الترحيب", "Welcome offer") : a("الاشتراك", "Newsletter")} {s.code ? `· ${s.code}` : ""}</span>
              </li>
            ))}
          </ul>
        ) : <Empty text={a("لا يوجد مشتركون بعد", "No subscribers yet")} />}
      </Card>
      <Card title={a("العملاء المسجلون", "Registered customers")}>
        {data.registered.length ? (
          <ul className="divide-y divide-gold/10 text-sm">
            {data.registered.map((c) => (
              <li key={c.id} className="flex flex-wrap justify-between gap-2 py-2">
                <span>{c.name} <span className="text-muted" dir="ltr">{c.email} {c.phone}</span></span>
                <span className="text-muted">{c.orders} {a("طلب", c.orders === 1 ? "order" : "orders")} · {money(c.spent, lang)}</span>
              </li>
            ))}
          </ul>
        ) : <Empty text={a("لا يوجد عملاء مسجلون بعد", "No registered customers yet")} />}
      </Card>
      <Card title={a("عملاء بدون حساب", "Guest customers")}>
        {data.guests.length ? (
          <ul className="divide-y divide-gold/10 text-sm">
            {data.guests.map((c) => (
              <li key={c.phone} className="flex flex-wrap justify-between gap-2 py-2">
                <span>{c.name} <span className="text-muted" dir="ltr">{c.phone}</span></span>
                <span className="text-muted">{c.orders} {a("طلب", c.orders === 1 ? "order" : "orders")} · {money(c.spent, lang)}</span>
              </li>
            ))}
          </ul>
        ) : <Empty text={a("لا يوجد", "None yet")} />}
      </Card>
    </div>
  );
}

// ---------------- Discounts ----------------
/** Seasonal offers. Dates of Ramadan and the two Eids follow the moon, so they are approximate: check them before saving. */
const SEASONS = [
  { code: "RAMADAN27", ar: "رمضان 2027", en: "Ramadan 2027", value: 15, start: "2027-02-07", end: "2027-03-09" },
  { code: "EIDFITR27", ar: "عيد الفطر 2027", en: "Eid al-Fitr 2027", value: 20, start: "2027-03-09", end: "2027-03-14" },
  { code: "EIDADHA27", ar: "عيد الأضحى 2027", en: "Eid al-Adha 2027", value: 20, start: "2027-05-14", end: "2027-05-20" },
  { code: "QATAR27", ar: "اليوم الوطني 2027", en: "National Day 2027", value: 18, start: "2027-12-15", end: "2027-12-19" },
];

export function DiscountsTab({ owner }: { owner: boolean }) {
  const a = useA();
  const { data, refetch } = useQuery({ queryKey: ["discounts"], queryFn: () => adminDiscounts() });
  const [d, setD] = useState<Partial<DiscountRow>>({ kind: "percent", value: 10, min_subtotal: 0, max_uses: 0, active: 1, expires_at: "" });
  const [err, setErr] = useState("");
  const manual = (data ?? []).filter((x) => !x.code.startsWith("SUHAIL10-"));
  const welcome = (data ?? []).filter((x) => x.code.startsWith("SUHAIL10-"));
  async function save() {
    setErr("");
    try {
      const r = await adminSaveDiscount({
        data: { id: d.id, code: d.code ?? "", kind: (d.kind as "percent" | "fixed") ?? "percent", value: Number(d.value), min_subtotal: Number(d.min_subtotal ?? 0), max_uses: Number(d.max_uses ?? 0), active: !!d.active, expires_at: d.expires_at ?? "", starts_at: d.starts_at ?? "" },
      });
      if (!r.ok) setErr(a("هذا الكود موجود", "Code already exists"));
      else {
        setD({ kind: "percent", value: 10, min_subtotal: 0, max_uses: 0, active: 1, expires_at: "" });
        await refetch();
      }
    } catch {
      setErr(a("تحقق من الكود (3 أحرف أو أكثر بالإنجليزية والأرقام)", "Check the code (3+ letters/numbers)"));
    }
  }
  return (
    <div className="space-y-6">
      {owner ? (
        <Card title={d.id ? a("تعديل كود", "Edit code") : a("كود خصم جديد", "New discount code")}>
          <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
            <L label={a("الكود", "Code")}><input dir="ltr" value={d.code ?? ""} onChange={(e) => setD({ ...d, code: e.target.value.toUpperCase() })} className={aInput} placeholder="EID20" /></L>
            <L label={a("النوع", "Type")}>
              <select value={d.kind} onChange={(e) => setD({ ...d, kind: e.target.value })} className={aInput}>
                <option value="percent">%</option>
                <option value="fixed">{a("مبلغ ثابت", "Fixed amount")}</option>
              </select>
            </L>
            <L label={a("القيمة", "Value")}><input type="number" value={d.value ?? 0} onChange={(e) => setD({ ...d, value: Number(e.target.value) })} className={aInput} /></L>
            <L label={a("حد أدنى للطلب", "Min order")}><input type="number" value={d.min_subtotal ?? 0} onChange={(e) => setD({ ...d, min_subtotal: Number(e.target.value) })} className={aInput} /></L>
            <L label={a("عدد الاستخدامات (0 بلا حد)", "Max uses (0 = no limit)")}><input type="number" value={d.max_uses ?? 0} onChange={(e) => setD({ ...d, max_uses: Number(e.target.value) })} className={aInput} /></L>
            <L label={a("ينتهي في", "Expires")}><input type="date" value={d.expires_at ?? ""} onChange={(e) => setD({ ...d, expires_at: e.target.value })} className={aInput} /></L>
            <L label={a("يبدأ في (اختياري)", "Starts (optional)")}><input type="date" value={d.starts_at ?? ""} onChange={(e) => setD({ ...d, starts_at: e.target.value })} className={aInput} /></L>
          </div>
          {!d.id ? (
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <span className="text-xs text-muted">{a("عروض جاهزة (تملأ الحقول، وأنت تختار النسبة وتحفظ):", "Ready offers (fill the form; you pick the value and save):")}</span>
              {SEASONS.map((x) => (
                <button key={x.code} type="button" onClick={() => setD({ ...d, code: x.code, kind: "percent", value: x.value, starts_at: x.start, expires_at: x.end, active: 1, max_uses: 0 })} className="rounded-full border border-gold/30 px-3 py-1 text-xs text-goldhi hover:bg-gold/10">
                  {a(x.ar, x.en)}
                </button>
              ))}
            </div>
          ) : null}
          <div className="mt-3 flex items-center gap-4">
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={!!d.active} onChange={(e) => setD({ ...d, active: e.target.checked ? 1 : 0 })} /> {a("مفعل", "Active")}</label>
            <Btn onClick={() => void save()}>{a("حفظ", "Save")}</Btn>
            {d.id ? <Btn tone="ghost" onClick={() => setD({ kind: "percent", value: 10, active: 1 })}>{a("إلغاء", "Cancel")}</Btn> : null}
          </div>
          {err ? <p className="mt-2 text-sm text-red-300">{err}</p> : null}
        </Card>
      ) : null}
      <Card title={a("الأكواد", "Codes")}>
        {!data ? <Skeleton /> : !manual.length ? <Empty text={a("لا توجد أكواد", "No codes yet")} /> : (
          <ul className="divide-y divide-gold/10 text-sm">
            {manual.map((x) => (
              <li key={x.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                <span className={`font-mono ${x.active ? "text-goldhi" : "text-muted line-through"}`} dir="ltr">{x.code}</span>
                <span>{x.kind === "percent" ? `${x.value}%` : `${x.value} QAR`}</span>
                <span className="text-muted">{a("استخدم", "Used")} {x.used}{x.max_uses ? `/${x.max_uses}` : ""}</span>
                <span className="text-muted" dir="ltr">{x.starts_at ? `${x.starts_at} → ` : ""}{x.expires_at || "-"}</span>
                {owner ? <button type="button" onClick={() => setD(x)} className="text-goldhi underline">{a("تعديل", "Edit")}</button> : null}
              </li>
            ))}
          </ul>
        )}
      </Card>
      <Card title={a("أكواد الترحيب 10% (تنشأ تلقائيا)", "10% welcome codes (created automatically)")}>
        <p className="text-sm text-muted">
          {a(`صدر ${welcome.length} كود، واستخدم منها ${welcome.filter((w) => w.used > 0).length}.`, `${welcome.length} issued, ${welcome.filter((w) => w.used > 0).length} used.`)}
        </p>
      </Card>
    </div>
  );
}

// ---------------- Messages ----------------
export function MessagesTab() {
  const a = useA();
  const lang = useLang();
  const { data, refetch } = useQuery({ queryKey: ["messages"], queryFn: () => adminMessages() });
  const kinds: Record<string, string> = { general: a("استفسار", "Question"), special: a("طلب خاص", "Special request"), corporate: a("هدايا شركات", "Corporate gifts"), support: a("مساعدة في طلب", "Order help") };
  if (!data) return <Skeleton />;
  if (!data.length) return <Empty text={a("لا توجد رسائل", "No messages")} />;
  return (
    <ul className="space-y-3">
      {data.map((m) => (
        <li key={m.id} className={`rounded-2xl border border-gold/15 bg-navy p-4 ${m.status === "done" ? "opacity-60" : ""}`}>
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
            <span className="font-semibold">{m.name} <span className="text-muted" dir="ltr">{m.phone} {m.email}</span></span>
            <span className="text-xs text-muted">{kinds[m.kind] ?? m.kind} · {fmtDate(m.created_at, lang)}</span>
          </div>
          <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-cream/85">{m.body}</p>
          <div className="mt-3 flex gap-2">
            {m.phone ? <a href={waLink(m.phone.startsWith("+") || m.phone.startsWith("974") ? m.phone : `974${m.phone}`, "")} target="_blank" rel="noopener noreferrer" className="rounded-lg border border-[#1f8f55] px-3 py-1.5 text-xs text-[#4fd18b]">WhatsApp</a> : null}
            <Btn tone="ghost" onClick={async () => { await adminSetMessage({ data: { id: m.id, status: m.status === "open" ? "done" : "open" } }); await refetch(); }}>
              {m.status === "open" ? a("تم الرد", "Mark done") : a("إعادة فتح", "Reopen")}
            </Btn>
          </div>
        </li>
      ))}
    </ul>
  );
}

// ---------------- Settings ----------------
export function SettingsTab({ owner }: { owner: boolean }) {
  const { data } = useQuery({ queryKey: ["settings"], queryFn: () => adminGetSettings() });
  if (!data) return <Skeleton />;
  return <SettingsForm initial={data} owner={owner} />;
}

function SettingsForm({ initial, owner }: { initial: StoreSettings; owner: boolean }) {
  const a = useA();
  const [s, setS] = useState<StoreSettings>(initial);
  const [msg, setMsg] = useState("");
  const set = <K extends keyof StoreSettings>(k: K, v: StoreSettings[K]) => setS((x) => ({ ...x, [k]: v }));
  return (
    <div className="space-y-6">
      {!owner ? <p className="text-sm text-goldhi">{a("الإعدادات للمالك فقط، يمكنك المشاهدة.", "Settings are owner only. View only.")}</p> : null}
      <Card title={a("التواصل", "Contact")}>
        <div className="grid gap-3 sm:grid-cols-2">
          <L label={a("رقم واتساب لاستقبال الطلبات (مع رمز الدولة 974)", "WhatsApp number for orders (with 974)")}><input dir="ltr" value={s.whatsapp} onChange={(e) => set("whatsapp", e.target.value)} placeholder="97455555555" className={aInput} /></L>
          <L label={a("البريد الإلكتروني", "Email")}><input dir="ltr" value={s.email} onChange={(e) => set("email", e.target.value)} className={aInput} /></L>
          <L label={a("العنوان عربي", "Address AR")}><input value={s.address_ar} onChange={(e) => set("address_ar", e.target.value)} className={aInput} /></L>
          <L label={a("العنوان إنجليزي", "Address EN")}><input dir="ltr" value={s.address_en} onChange={(e) => set("address_en", e.target.value)} className={aInput} /></L>
          <L label={a("ساعات العمل عربي", "Hours AR")}><input value={s.hours_ar} onChange={(e) => set("hours_ar", e.target.value)} className={aInput} /></L>
          <L label={a("ساعات العمل إنجليزي", "Hours EN")}><input dir="ltr" value={s.hours_en} onChange={(e) => set("hours_en", e.target.value)} className={aInput} /></L>
        </div>
      </Card>
      <Card title={a("شريط الإعلان أعلى الموقع", "Announcement bar")}>
        <div className="grid gap-3 sm:grid-cols-2">
          <L label={a("عربي", "Arabic")}><input value={s.announcement_ar} onChange={(e) => set("announcement_ar", e.target.value)} className={aInput} /></L>
          <L label={a("إنجليزي", "English")}><input dir="ltr" value={s.announcement_en} onChange={(e) => set("announcement_en", e.target.value)} className={aInput} /></L>
        </div>
      </Card>
      <Card title={a("صناديق VIP للهدايا", "VIP gift boxes")}>
        <p className="mb-3 text-xs text-muted">{a("سعر ثابت لكل صندوق مهما كانت أنواع العسل الأربعة التي يختارها العميل. اترك السعر 0 لإخفاء الصندوق من صفحة الهدايا.", "One set price per box, whatever four honeys the customer picks. Leave 0 to hide the box from the gift page.")}</p>
        <div className="grid gap-4 sm:grid-cols-2">
          <L label={a("سعر صندوق VIP (ر.ق)", "VIP box price (QAR)")}><input type="number" min={0} value={s.giftVip?.vip ?? 0} onChange={(e) => set("giftVip", { ...(s.giftVip ?? { vip: 0, vvip: 0 }), vip: Number(e.target.value) })} className={aInput} /></L>
          <L label={a("سعر صندوق VVIP (ر.ق)", "VVIP box price (QAR)")}><input type="number" min={0} value={s.giftVip?.vvip ?? 0} onChange={(e) => set("giftVip", { ...(s.giftVip ?? { vip: 0, vvip: 0 }), vvip: Number(e.target.value) })} className={aInput} /></L>
        </div>
      </Card>
      <Card title={a("إحصائيات الزوار والإعلانات", "Visitor analytics and ads")}>
        <p className="mb-3 text-xs text-muted">{a("الصق رقم القياس من Google Analytics (يبدأ بـ G-) ورقم Meta Pixel من مدير الإعلانات في فيسبوك. يبدأ التتبع فور الحفظ: زيارات الصفحات، الإضافة للسلة، بدء الطلب، وإتمام الشراء. اتركهما فارغين لإيقاف التتبع.", "Paste your Google Analytics measurement ID (starts with G-) and your Meta Pixel ID from Facebook Ads Manager. Tracking starts as soon as you save: page views, add to cart, checkout and purchases. Leave empty to turn tracking off.")}</p>
        <div className="grid gap-4 sm:grid-cols-2">
          <L label="Google Analytics 4 (G-XXXXXXX)"><input dir="ltr" value={s.analytics?.ga4 ?? ""} onChange={(e) => set("analytics", { ga4: e.target.value.trim().toUpperCase(), metaPixel: s.analytics?.metaPixel ?? "" })} placeholder="G-XXXXXXXXXX" className={aInput} /></L>
          <L label="Meta Pixel ID"><input dir="ltr" inputMode="numeric" value={s.analytics?.metaPixel ?? ""} onChange={(e) => set("analytics", { ga4: s.analytics?.ga4 ?? "", metaPixel: e.target.value.replace(/\D/g, "") })} placeholder="1234567890" className={aInput} /></L>
        </div>
      </Card>
      <Card title={a("نقاط سهيل (برنامج الولاء)", "Suhail points (loyalty)")}>
        <p className="mb-3 text-xs text-muted">{a("العميل المسجل يكسب نقاطا عن كل طلب بعد أن تجعل حالته «تم التوصيل»، ويستخدمها خصما في صفحة إتمام الطلب. الإلغاء أو الإرجاع يسحب النقاط المكتسبة ويعيد المستخدمة.", "Signed-in customers earn points on each order once you mark it Delivered, and spend them as a discount at checkout. Cancelling or returning takes back earned points and gives back spent ones.")}</p>
        {(() => {
          const lo = s.loyalty ?? { enabled: true, perQar: 1, valuePer100: 5 };
          return (
            <div className="grid gap-4 sm:grid-cols-3">
              <label className="flex items-center gap-2 text-sm text-cream"><input type="checkbox" checked={lo.enabled} onChange={(e) => set("loyalty", { ...lo, enabled: e.target.checked })} /> {a("البرنامج مفعل", "Programme on")}</label>
              <L label={a("نقاط لكل 1 ر.ق", "Points per QAR 1")}><input type="number" min={0} step={0.5} value={lo.perQar} onChange={(e) => set("loyalty", { ...lo, perQar: Number(e.target.value) })} className={aInput} /></L>
              <L label={a("قيمة 100 نقطة (ر.ق)", "Value of 100 points (QAR)")}><input type="number" min={0} value={lo.valuePer100} onChange={(e) => set("loyalty", { ...lo, valuePer100: Number(e.target.value) })} className={aInput} /></L>
            </div>
          );
        })()}
      </Card>
      <Card title={a("التوصيل والرسوم", "Delivery and fees")}>
        <div className="grid gap-3 sm:grid-cols-3">
          <L label={a("توصيل مجاني فوق (0 لإيقافه)", "Free delivery over (0 = off)")}><input type="number" value={s.freeDeliveryOver} onChange={(e) => set("freeDeliveryOver", Number(e.target.value))} className={aInput} /></L>
          <L label={a("رسوم تغليف الهدية", "Gift wrap fee")}><input type="number" value={s.giftWrapFee} onChange={(e) => set("giftWrapFee", Number(e.target.value))} className={aInput} /></L>
          <L label={a("تنبيه المخزون عند", "Low stock alert at")}><input type="number" value={s.lowStock} onChange={(e) => set("lowStock", Number(e.target.value))} className={aInput} /></L>
        </div>
        <p className="mb-2 mt-5 text-xs text-muted">{a("مناطق التوصيل", "Delivery areas")}</p>
        <div className="space-y-2">
          {s.zones.map((z, i) => (
            <div key={i} className="grid grid-cols-[1fr_1fr_90px_auto] gap-2">
              <input value={z.ar} onChange={(e) => set("zones", s.zones.map((x, j) => (j === i ? { ...x, ar: e.target.value } : x)))} className={aInput} />
              <input dir="ltr" value={z.en} onChange={(e) => set("zones", s.zones.map((x, j) => (j === i ? { ...x, en: e.target.value } : x)))} className={aInput} />
              <input type="number" value={z.fee} onChange={(e) => set("zones", s.zones.map((x, j) => (j === i ? { ...x, fee: Number(e.target.value) } : x)))} className={aInput} />
              <button type="button" onClick={() => set("zones", s.zones.filter((_, j) => j !== i))} className="px-2 text-red-300" aria-label="remove">×</button>
            </div>
          ))}
          <Btn tone="ghost" onClick={() => set("zones", [...s.zones, { id: `zone-${s.zones.length + 1}-${Date.now() % 10000}`, ar: "", en: "", fee: 20 }])}>{a("+ منطقة", "+ Area")}</Btn>
        </div>
      </Card>
      <Card title={a("الشحن لدول الخليج (أرامكس)", "GCC shipping (Aramex)")}>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={s.gcc.enabled} onChange={(e) => set("gcc", { ...s.gcc, enabled: e.target.checked })} /> {a("تفعيل الشحن لدول الخليج", "Ship to GCC countries")}</label>
        <p className="mt-2 text-xs text-muted">{a("الرسوم = سعر أول كيلو + سعر كل كيلو إضافي. الوزن يحسب تلقائيا من أحجام المنتجات مع التغليف. الدفع لطلبات الخليج بالبطاقة مسبقا.", "Fee = first kg price + each extra kg. Weight is worked out from product sizes plus packaging. GCC orders are paid by card in advance.")}</p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <L label={a("شحن مجاني للخليج فوق (0 لإيقافه)", "Free GCC shipping over (0 = off)")}><input type="number" value={s.gcc.freeOver} onChange={(e) => set("gcc", { ...s.gcc, freeOver: Number(e.target.value) })} className={aInput} /></L>
          <L label={a("وزن التغليف (كغ)", "Packaging weight (kg)")}><input type="number" step="0.1" value={s.gcc.packagingKg} onChange={(e) => set("gcc", { ...s.gcc, packagingKg: Number(e.target.value) })} className={aInput} /></L>
        </div>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[520px] text-sm">
            <thead className="text-xs text-muted">
              <tr><th className="py-2 text-start">{a("الدولة", "Country")}</th><th className="text-start">{a("مفعل", "On")}</th><th className="text-start">{a("أول كيلو ر.ق", "First kg QAR")}</th><th className="text-start">{a("كل كيلو إضافي", "Each extra kg")}</th><th className="text-start">{a("أيام التوصيل", "Days")}</th></tr>
            </thead>
            <tbody>
              {s.gcc.countries.map((c, i) => {
                const up = (patch: Partial<typeof c>) => set("gcc", { ...s.gcc, countries: s.gcc.countries.map((x, j) => (j === i ? { ...x, ...patch } : x)) });
                return (
                  <tr key={c.id} className="border-t border-gold/10">
                    <td className="py-2">{a(c.ar, c.en)}</td>
                    <td><input type="checkbox" checked={c.enabled} onChange={(e) => up({ enabled: e.target.checked })} /></td>
                    <td><input type="number" value={c.base} onChange={(e) => up({ base: Number(e.target.value) })} className={`${aInput} w-24`} /></td>
                    <td><input type="number" value={c.perKg} onChange={(e) => up({ perKg: Number(e.target.value) })} className={`${aInput} w-24`} /></td>
                    <td><input dir="ltr" value={c.days} onChange={(e) => up({ days: e.target.value })} className={`${aInput} w-20`} /></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <label className="mt-4 flex items-center gap-2 text-sm"><input type="checkbox" checked={s.cardPayments} onChange={(e) => set("cardPayments", e.target.checked)} /> {a("إظهار الدفع بالبطاقة لطلبات قطر أيضا (عند ربط MyFatoorah)", "Also offer card payment for Qatar orders (once MyFatoorah is connected)")}</label>
      </Card>
      {owner ? (
        <div className="flex items-center gap-3">
          <Btn
            onClick={async () => {
              setMsg("");
              try {
                await adminSaveSettings({ data: s });
                setMsg(a("تم الحفظ", "Saved"));
              } catch {
                setMsg(a("تعذر الحفظ، تأكد من الحقول", "Could not save, check the fields"));
              }
            }}
          >
            {a("حفظ الإعدادات", "Save settings")}
          </Btn>
          {msg ? <span className="text-sm text-goldhi">{msg}</span> : null}
        </div>
      ) : null}
      {owner ? <KeysCard /> : null}
      <PasswordCard />
    </div>
  );
}

function KeysCard() {
  const a = useA();
  const { data, refetch } = useQuery({ queryKey: ["keys"], queryFn: () => adminKeysStatus() });
  const [mf, setMf] = useState("");
  const [rs, setRs] = useState("");
  const [to, setTo] = useState<string | null>(null);
  const [msg, setMsg] = useState("");
  if (!data) return <Skeleton />;
  const save = async (d: Parameters<typeof adminSaveKeys>[0]["data"]) => {
    setMsg("");
    try {
      await adminSaveKeys({ data: d });
      setMf("");
      setRs("");
      await refetch();
      setMsg(a("تم الحفظ", "Saved"));
    } catch {
      setMsg(a("تعذر الحفظ", "Could not save"));
    }
  };
  return (
    <Card title={a("الدفع والتنبيهات", "Payments and alerts")}>
      <div className="space-y-6 text-sm">
        <div>
          <p className="font-semibold text-cream">MyFatoorah {data.mfSet ? <span className="ms-2 rounded-full bg-emerald-400/15 px-2 py-0.5 text-xs text-emerald-200">{a("مربوط", "Connected")} {data.mfHint}</span> : <span className="ms-2 rounded-full bg-amber-400/15 px-2 py-0.5 text-xs text-amber-200">{a("غير مربوط", "Not connected")}</span>}</p>
          <p className="mt-1 text-xs text-muted">{a("الصق مفتاح API الحي من حساب MyFatoorah (Integration Settings > API Key). لا يظهر المفتاح بعد الحفظ.", "Paste the live API key from your MyFatoorah account (Integration Settings > API Key). It is hidden after saving.")}</p>
          <div className="mt-2 grid gap-2 sm:grid-cols-[1fr_140px_auto]">
            <input type="password" autoComplete="off" dir="ltr" value={mf} onChange={(e) => setMf(e.target.value)} placeholder="API key" className={aInput} />
            <select value={data.mfCountry} onChange={(e) => void save({ mfCountry: e.target.value as "QAT" })} className={aInput}>
              <option value="QAT">Qatar</option><option value="KWT">Kuwait</option><option value="SAU">Saudi</option><option value="ARE">UAE</option><option value="BHR">Bahrain</option><option value="OMN">Oman</option>
            </select>
            <Btn onClick={() => void save({ mfToken: mf })}>{a("حفظ", "Save")}</Btn>
          </div>
          {data.mfSet ? <button type="button" className="mt-2 text-xs text-red-300" onClick={() => void save({ clearMf: true })}>{a("إزالة المفتاح", "Remove key")}</button> : null}
        </div>
        <div>
          <p className="font-semibold text-cream">{a("بريد الطلبات الجديدة (Resend)", "New-order emails (Resend)")} {data.resendSet ? <span className="ms-2 rounded-full bg-emerald-400/15 px-2 py-0.5 text-xs text-emerald-200">{a("مفعل", "On")} {data.resendHint}</span> : <span className="ms-2 rounded-full bg-amber-400/15 px-2 py-0.5 text-xs text-amber-200">{a("غير مفعل", "Off")}</span>}</p>
          <p className="mt-1 text-xs text-muted">{a("أنشئ حسابا مجانيا في resend.com ببريد المتجر، ثم API Keys > Create، والصق المفتاح هنا.", "Create a free account at resend.com with the store email, then API Keys > Create, and paste the key here.")}</p>
          <div className="mt-2 grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
            <input type="password" autoComplete="off" dir="ltr" value={rs} onChange={(e) => setRs(e.target.value)} placeholder="re_..." className={aInput} />
            <input type="email" dir="ltr" value={to ?? data.notifyEmail} onChange={(e) => setTo(e.target.value)} placeholder="info@suhailhoneys.com" className={aInput} />
            <Btn onClick={() => void save({ resendKey: rs || undefined, notifyEmail: to ?? data.notifyEmail })}>{a("حفظ", "Save")}</Btn>
          </div>
          <div className="mt-2 flex gap-4">
            {data.resendSet ? (
              <button type="button" className="text-xs text-goldhi" onClick={async () => { const r = await adminTestEmail(); setMsg(r.ok ? a("أرسلنا رسالة تجريبية", "Test email sent") : a("لم تصل، تأكد من المفتاح والبريد", "Failed, check the key and email")); }}>{a("إرسال رسالة تجريبية", "Send a test email")}</button>
            ) : null}
            {data.resendSet ? <button type="button" className="text-xs text-red-300" onClick={() => void save({ clearResend: true })}>{a("إيقاف", "Turn off")}</button> : null}
          </div>
        </div>
        {msg ? <p className="text-goldhi">{msg}</p> : null}
      </div>
    </Card>
  );
}

function PasswordCard() {
  const a = useA();
  const [cur, setCur] = useState("");
  const [next, setNext] = useState("");
  const [msg, setMsg] = useState("");
  return (
    <Card title={a("تغيير كلمة المرور", "Change password")}>
      <div className="grid max-w-xl gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
        <L label={a("الحالية", "Current")}><input type="password" value={cur} onChange={(e) => setCur(e.target.value)} className={aInput} /></L>
        <L label={a("الجديدة (10 أحرف على الأقل)", "New (10+ characters)")}><input type="password" value={next} onChange={(e) => setNext(e.target.value)} className={aInput} /></L>
        <Btn
          tone="ghost"
          onClick={async () => {
            try {
              const r = await adminChangePassword({ data: { current: cur, next } });
              setMsg(r.ok ? a("تم التغيير", "Changed") : a("كلمة المرور الحالية غير صحيحة", "Current password is wrong"));
            } catch {
              setMsg(a("كلمة المرور الجديدة قصيرة", "New password is too short"));
            }
          }}
        >
          {a("تغيير", "Change")}
        </Btn>
      </div>
      {msg ? <p className="mt-2 text-sm text-goldhi">{msg}</p> : null}
    </Card>
  );
}

// ---------------- Staff ----------------
function fill30<T extends { day: string; revenue: number }>(rows: T[]) {
  const by = new Map(rows.map((r) => [r.day, r]));
  const out: { day: string; revenue: number }[] = [];
  const now = new Date(Date.now() + 3 * 3600 * 1000);
  for (let i = 29; i >= 0; i--) {
    const d = new Date(now.getTime() - i * 86400000).toISOString().slice(0, 10);
    out.push({ day: d, revenue: Number(by.get(d)?.revenue ?? 0) });
  }
  return out;
}

export function StaffTab({ meId }: { meId?: number }) {
  const a = useA();
  const lang = useLang();
  const { data, refetch } = useQuery({ queryKey: ["staff"], queryFn: () => adminStaff() });
  const [f, setF] = useState({ name: "", email: "", password: "", role: "staff" as "staff" | "owner" });
  const [msg, setMsg] = useState("");
  return (
    <div className="space-y-6">
      <Card title={a("إضافة موظف", "Add team member")}>
        <p className="mb-3 text-xs text-muted">{a("الموظف يدير الطلبات والمنتجات والمخزون والرسائل. المالك فقط يغير الإعدادات والخصومات والفريق.", "Staff manage orders, products, stock and messages. Only owners change settings, discounts and the team.")}</p>
        <div className="grid gap-3 sm:grid-cols-4">
          <L label={a("الاسم", "Name")}><input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} className={aInput} /></L>
          <L label={a("البريد", "Email")}><input dir="ltr" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} className={aInput} /></L>
          <L label={a("كلمة مرور مؤقتة (10+)", "Temporary password (10+)")}><input type="password" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} className={aInput} /></L>
          <L label={a("الصلاحية", "Role")}>
            <select value={f.role} onChange={(e) => setF({ ...f, role: e.target.value as "staff" | "owner" })} className={aInput}>
              <option value="staff">{a("موظف", "Staff")}</option>
              <option value="owner">{a("مالك", "Owner")}</option>
            </select>
          </L>
        </div>
        <div className="mt-3 flex items-center gap-3">
          <Btn
            onClick={async () => {
              setMsg("");
              try {
                const r = await adminAddStaff({ data: f });
                if (r.ok) {
                  setF({ name: "", email: "", password: "", role: "staff" });
                  await refetch();
                } else setMsg(a("البريد مستخدم", "Email already used"));
              } catch {
                setMsg(a("تحقق من الحقول", "Check the fields"));
              }
            }}
          >
            {a("إضافة", "Add")}
          </Btn>
          {msg ? <span className="text-sm text-red-300">{msg}</span> : null}
        </div>
      </Card>
      <Card title={a("الفريق", "Team")}>
        {!data ? <Skeleton /> : (
          <ul className="divide-y divide-gold/10 text-sm">
            {data.map((m) => (
              <li key={m.id} className={`flex flex-wrap items-center justify-between gap-2 py-2 ${m.active ? "" : "opacity-50"}`}>
                <span>{m.name} <span className="text-muted" dir="ltr">{m.email}</span></span>
                <span className="text-muted">{m.role === "owner" ? a("مالك", "Owner") : a("موظف", "Staff")} · {fmtDate(m.created_at, lang)}</span>
                {m.id === meId ? <span className="text-xs text-gold">{a("أنت", "You")}</span> : (
                <Btn tone={m.active ? "danger" : "ghost"} onClick={async () => { await adminToggleStaff({ data: { id: m.id, active: !m.active } }); await refetch(); }}>
                  {m.active ? a("إيقاف", "Disable") : a("تفعيل", "Enable")}
                </Btn>)}
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
