import { DeliveryTab } from "../../components/admin-delivery";
import { CartDraftsTab } from "../../components/admin-carts";
import { Link, createFileRoute, useNavigate, useRouter } from "@tanstack/react-router";
import { useState } from "react";
import { aInput, useA } from "../../components/admin-ui";
import { OrderAlert } from "../../components/order-alert";
import { BlogTab } from "../../components/admin-blog";
import {
  CustomersTab,
  DashboardTab,
  DiscountsTab,
  MessagesTab,
  OrdersTab,
  ProductsTab,
  SettingsTab,
  StaffTab,
  StockTab,
} from "../../components/admin-tabs";
import { adminLogin, adminLogout, adminSetup, adminStatus } from "../../lib/admin.functions";
import { useLang } from "../../lib/i18n";
import { setLang } from "../../lib/store.functions";

const TABS = ["dashboard", "orders", "carts", "delivery", "products", "stock", "customers", "discounts", "messages", "blog", "settings", "staff"] as const;
type Tab = (typeof TABS)[number];

export const Route = createFileRoute("/admin/")({
  validateSearch: (s: Record<string, unknown>): { tab?: Tab } => ({ tab: TABS.includes(s.tab as Tab) ? (s.tab as Tab) : undefined }),
  loader: () => adminStatus(),
  head: () => ({ meta: [{ title: "لوحة التحكم | Admin | Suhail" }, { name: "robots", content: "noindex, nofollow" }] }),
  component: AdminPage,
});

function AdminPage() {
  const status = Route.useLoaderData();
  const { tab = "dashboard" } = Route.useSearch();
  const a = useA();
  const lang = useLang();
  const router = useRouter();
  const navigate = useNavigate();
  if (!status.admin) return <Gate needsSetup={status.needsSetup} />;
  const admin = status.admin;
  const owner = admin.role === "owner";
  const labels: Record<Tab, string> = {
    dashboard: a("الرئيسية", "Overview"),
    orders: a("الطلبات", "Orders"),
    carts: a("السلات المتروكة", "Abandoned carts"),
    delivery: a("التوصيل", "Delivery"),
    products: a("المنتجات", "Products"),
    stock: a("المخزون", "Stock"),
    customers: a("العملاء والبريد", "Customers and emails"),
    discounts: a("الخصومات", "Discounts"),
    messages: a("الرسائل", "Messages"),
    blog: a("المدونة", "Blog"),
    settings: a("الإعدادات", "Settings"),
    staff: a("الفريق", "Team"),
  };
  const visible = TABS.filter((t) => t !== "staff" || owner);
  const go = (t: string) => void navigate({ to: "/admin", search: { tab: t as Tab } });
  return (
    <div className="min-h-dvh bg-ground">
      <header className="sticky top-0 z-30 border-b border-gold/15 bg-navy/95 backdrop-blur">
        <div className="mx-auto flex min-h-16 max-w-[1400px] flex-wrap items-center gap-x-4 gap-y-2 px-4 py-2">
          <img src="/assets/brand/logo-gold.png" alt="Suhail" width={700} height={850} className="h-10 w-auto" />
          <span className="hidden text-sm text-muted sm:inline">{a("لوحة التحكم", "Admin")}</span>
          <div className="ms-auto flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
            <OrderAlert onOpen={() => go("orders")} />
            <Link to="/" target="_blank" className="text-cream/80 hover:text-goldhi">{a("عرض المتجر", "View store")}</Link>
            <button type="button" className="text-cream/80 hover:text-goldhi" onClick={async () => { await setLang({ data: { lang: lang === "ar" ? "en" : "ar" } }); window.location.reload(); }}>
              {lang === "ar" ? "English" : "العربية"}
            </button>
            <span className="hidden text-muted sm:inline">{admin.name}</span>
            <button type="button" className="text-cream/80 hover:text-red-300" onClick={async () => { await adminLogout(); await router.invalidate(); }}>
              {a("خروج", "Sign out")}
            </button>
          </div>
        </div>
        <nav className="mx-auto flex max-w-[1400px] gap-1 overflow-x-auto px-4 pb-2">
          {visible.map((t) => (
            <button key={t} type="button" onClick={() => go(t)} className={`shrink-0 rounded-lg px-3 py-1.5 text-sm ${t === tab ? "bg-gold text-ground" : "text-cream/80 hover:bg-surface"}`}>
              {labels[t]}
            </button>
          ))}
        </nav>
      </header>
      <div className="mx-auto max-w-[1400px] px-4 py-6">
        <h1 className="mb-6 text-2xl font-semibold text-cream">{labels[tab]}</h1>
        {tab === "dashboard" ? <DashboardTab go={go} /> : null}
        {tab === "orders" ? <OrdersTab /> : null}
        {tab === "carts" ? <CartDraftsTab /> : null}
        {tab === "delivery" ? <DeliveryTab /> : null}
        {tab === "products" ? <ProductsTab /> : null}
        {tab === "stock" ? <StockTab /> : null}
        {tab === "customers" ? <CustomersTab /> : null}
        {tab === "discounts" ? <DiscountsTab owner={owner} /> : null}
        {tab === "messages" ? <MessagesTab /> : null}
        {tab === "blog" ? <BlogTab owner={owner} /> : null}
        {tab === "settings" ? <SettingsTab owner={owner} /> : null}
        {tab === "staff" && owner ? <StaffTab meId={(admin as { id?: number }).id} /> : null}
      </div>
    </div>
  );
}

function Gate({ needsSetup }: { needsSetup: boolean }) {
  const a = useA();
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <div className="flex min-h-dvh items-center justify-center bg-ground px-4">
      <form
        className="w-full max-w-sm space-y-4 rounded-2xl border border-gold/20 bg-navy p-8"
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          setErr("");
          try {
            const r = needsSetup ? await adminSetup({ data: { name, email, password } }) : await adminLogin({ data: { email, password } });
            if (r.ok) await router.invalidate();
            else setErr(r.error === "too_many" ? a("محاولات كثيرة، انتظر 15 دقيقة", "Too many attempts, wait 15 minutes") : a("البيانات غير صحيحة", "Wrong details"));
          } catch {
            setErr(needsSetup ? a("كلمة المرور 10 أحرف على الأقل والبريد صحيح", "Password must be 10+ characters and a valid email") : a("البيانات غير صحيحة", "Wrong details"));
          } finally {
            setBusy(false);
          }
        }}
      >
        <img src="/assets/brand/logo-gold.png" alt="Suhail" width={700} height={850} className="mx-auto h-20 w-auto" />
        <h1 className="text-center text-xl font-semibold">{needsSetup ? a("إنشاء حساب المالك", "Create the owner account") : a("دخول لوحة التحكم", "Admin sign in")}</h1>
        {needsSetup ? <p className="text-center text-xs text-muted">{a("أول حساب ينشأ هنا يصبح المالك. بعدها يغلق هذا النموذج.", "The first account created here becomes the owner. This form then closes.")}</p> : null}
        {needsSetup ? (
          <label className="block text-sm">{a("الاسم", "Name")}<input required value={name} onChange={(e) => setName(e.target.value)} className={`${aInput} mt-1`} /></label>
        ) : null}
        <label className="block text-sm">{a("البريد", "Email")}<input dir="ltr" type="email" required autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} className={`${aInput} mt-1`} /></label>
        <label className="block text-sm">{a("كلمة المرور", "Password")}<input dir="ltr" type="password" required autoComplete={needsSetup ? "new-password" : "current-password"} value={password} onChange={(e) => setPassword(e.target.value)} className={`${aInput} mt-1`} /></label>
        {err ? <p className="text-sm text-red-300" role="alert">{err}</p> : null}
        <button type="submit" disabled={busy} className="w-full rounded-lg bg-gold py-2.5 font-semibold text-ground disabled:opacity-60">
          {needsSetup ? a("إنشاء الحساب", "Create account") : a("دخول", "Sign in")}
        </button>
      </form>
    </div>
  );
}
