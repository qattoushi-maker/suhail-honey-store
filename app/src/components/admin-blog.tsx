import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { adminDeletePost, adminPosts, adminSavePost, type AdminPost } from "../lib/admin.functions";
import { Btn, Card, Empty, L, Skeleton, aInput, fmtDate, useA } from "./admin-ui";
import { PostBody } from "./post-body";

type Draft = Omit<AdminPost, "id" | "published_at" | "health" | "published"> & { id?: number; health: boolean; published: boolean };
const EMPTY: Draft = { slug: "", title_ar: "", title_en: "", excerpt_ar: "", excerpt_en: "", body_ar: "", body_en: "", image: "", tags: "guide", health: false, published: true };
const TAGS = [
  { id: "health", ar: "صحة", en: "Health" },
  { id: "guide", ar: "دليل العسل", en: "Honey guide" },
  { id: "beauty", ar: "جمال", en: "Beauty" },
  { id: "news", ar: "أخبار", en: "News" },
];

export function BlogTab({ owner }: { owner: boolean }) {
  const a = useA();
  const { data, refetch } = useQuery({ queryKey: ["posts"], queryFn: () => adminPosts() });
  const [edit, setEdit] = useState<Draft | null>(null);
  if (edit) return <PostEditor draft={edit} onClose={async () => { setEdit(null); await refetch(); }} owner={owner} />;
  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted">{a("المقالات تظهر في صفحة المدونة وفي جوجل.", "Articles appear on the blog page and in Google.")}</p>
        <Btn onClick={() => setEdit({ ...EMPTY })}>{a("+ مقال جديد", "+ New article")}</Btn>
      </div>
      {!data ? (
        <Skeleton />
      ) : !data.length ? (
        <Empty text={a("لا توجد مقالات", "No articles")} />
      ) : (
        <ul className="grid gap-3 md:grid-cols-2">
          {data.map((p) => (
            <li key={p.id}>
              <button
                type="button"
                onClick={() => setEdit({ ...p, health: !!p.health, published: !!p.published })}
                className="flex w-full items-center gap-4 rounded-2xl border border-gold/15 bg-navy/60 p-3 text-start hover:border-gold/40"
              >
                <img src={p.image || "/assets/icons/comb.png"} alt="" width={96} height={64} className="h-16 w-24 shrink-0 rounded-lg object-cover" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-cream">{p.title_ar}</span>
                  <span className="block text-xs text-muted">
                    {p.published ? a("منشور", "Published") : a("مسودة", "Draft")} · {fmtDate(p.published_at, "ar")}
                  </span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function PostEditor({ draft, onClose, owner }: { draft: Draft; onClose: () => Promise<void>; owner: boolean }) {
  const a = useA();
  const [d, setD] = useState<Draft>(draft);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [preview, setPreview] = useState(false);
  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setD((x) => ({ ...x, [k]: v }));

  async function upload(file: File) {
    setUploading(true);
    setErr("");
    try {
      const form = new FormData();
      form.append("file", file);
      const r = await fetch("/api/admin/upload", { method: "POST", body: form });
      const j = (await r.json()) as { ok: boolean; url?: string; error?: string };
      if (j.ok && j.url) set("image", j.url);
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
    const slug = d.slug || (d.title_en || "post").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || `post-${Date.now()}`;
    try {
      const r = await adminSavePost({ data: { ...d, slug, tags: (["health", "guide", "beauty", "news"].includes(d.tags) ? d.tags : "guide") as "guide" } });
      if (!r.ok) setErr(a("الرابط مستخدم لمقال آخر", "That URL name is used by another article"));
      else await onClose();
    } catch {
      setErr(a("تأكد من العنوان بالعربية، والرابط بأحرف إنجليزية صغيرة وأرقام وشرطة فقط", "Check the Arabic title, and the URL name: lowercase letters, numbers and hyphens"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-gold">{d.id ? a("تعديل مقال", "Edit article") : a("مقال جديد", "New article")}</h2>
        <Btn tone="ghost" onClick={() => void onClose()}>{a("رجوع", "Back")}</Btn>
      </div>
      <div className="grid gap-5 lg:grid-cols-[300px_1fr]">
        <div className="space-y-3">
          <img src={d.image || "/assets/icons/comb.png"} alt="" width={300} height={200} className="aspect-[3/2] w-full rounded-2xl bg-navy object-cover" />
          <label className="block cursor-pointer rounded-lg border border-dashed border-gold/40 px-3 py-2 text-center text-sm hover:border-gold">
            {uploading ? a("جار الرفع...", "Uploading...") : a("رفع صورة الغلاف", "Upload cover image")}
            <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={(e) => e.target.files?.[0] && void upload(e.target.files[0])} />
          </label>
          <L label={a("التصنيف", "Category")}>
            <select value={d.tags} onChange={(e) => set("tags", e.target.value)} className={aInput}>
              {TAGS.map((t) => <option key={t.id} value={t.id}>{a(t.ar, t.en)}</option>)}
            </select>
          </L>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={d.published} onChange={(e) => set("published", e.target.checked)} /> {a("منشور (يظهر للزوار)", "Published (visible to visitors)")}</label>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={d.health} onChange={(e) => set("health", e.target.checked)} /> {a("مقال صحي (يضيف تنبيه استشر طبيبك)", "Health article (adds the ask-your-doctor note)")}</label>
          <div className="rounded-xl border border-gold/15 p-3 text-xs leading-relaxed text-muted">
            {a("طريقة الكتابة: اترك سطرا فارغا بين الفقرات. ابدأ السطر بـ ## للعنوان الفرعي، وبـ - للنقاط، وضع الكلام بين ** و ** ليظهر عريضا.", "Formatting: leave a blank line between paragraphs. Start a line with ## for a subheading, - for bullet points, and wrap text in ** ** for bold.")}
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <L label={a("العنوان بالعربية", "Title (Arabic)")}><input value={d.title_ar} onChange={(e) => set("title_ar", e.target.value)} className={aInput} /></L>
          <L label={a("العنوان بالإنجليزية", "Title (English)")}><input dir="ltr" value={d.title_en} onChange={(e) => set("title_en", e.target.value)} className={aInput} /></L>
          <L label={a("الملخص بالعربية", "Summary (Arabic)")}><textarea rows={3} value={d.excerpt_ar} onChange={(e) => set("excerpt_ar", e.target.value)} className={aInput} /></L>
          <L label={a("الملخص بالإنجليزية", "Summary (English)")}><textarea dir="ltr" rows={3} value={d.excerpt_en} onChange={(e) => set("excerpt_en", e.target.value)} className={aInput} /></L>
          <div className="sm:col-span-2">
            <L label={a("الرابط (إنجليزي، مثل honey-benefits)", "URL name (e.g. honey-benefits)")}><input dir="ltr" value={d.slug} onChange={(e) => set("slug", e.target.value)} className={aInput} /></L>
          </div>
          <L label={a("نص المقال بالعربية", "Article (Arabic)")}><textarea rows={18} value={d.body_ar} onChange={(e) => set("body_ar", e.target.value)} className={`${aInput} leading-relaxed`} /></L>
          <L label={a("نص المقال بالإنجليزية", "Article (English)")}><textarea dir="ltr" rows={18} value={d.body_en} onChange={(e) => set("body_en", e.target.value)} className={`${aInput} leading-relaxed`} /></L>
        </div>
      </div>
      {err ? <p className="text-sm text-red-300">{err}</p> : null}
      <div className="flex flex-wrap items-center gap-3">
        <Btn onClick={() => void save()} disabled={busy}>{busy ? a("جار الحفظ...", "Saving...") : a("حفظ", "Save")}</Btn>
        <Btn tone="ghost" onClick={() => setPreview((x) => !x)}>{preview ? a("إخفاء المعاينة", "Hide preview") : a("معاينة", "Preview")}</Btn>
        {d.id && d.published ? <a href={`/blog/${d.slug}`} target="_blank" rel="noopener noreferrer" className="text-sm text-goldhi">{a("فتح المقال في الموقع", "Open on site")}</a> : null}
        {d.id && owner ? (
          <Btn
            tone="danger"
            onClick={async () => {
              if (!window.confirm(a("حذف هذا المقال نهائيا؟", "Delete this article permanently?"))) return;
              await adminDeletePost({ data: { id: d.id! } });
              await onClose();
            }}
          >
            {a("حذف", "Delete")}
          </Btn>
        ) : null}
      </div>
      {preview ? (
        <Card title={a("معاينة", "Preview")}>
          <h1 className="font-display text-3xl text-cream">{d.title_ar}</h1>
          <p className="mt-2 text-cream/70">{d.excerpt_ar}</p>
          <div className="mt-6"><PostBody text={d.body_ar} /></div>
        </Card>
      ) : null}
    </div>
  );
}
