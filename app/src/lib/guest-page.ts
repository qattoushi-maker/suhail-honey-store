/** Read-only page for temporary guest links (e.g. the accountant). */
export const GUEST_HTML = `<!DOCTYPE html>
<html><head><title>Suhail Honey</title><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex, nofollow"><meta charset="UTF-8"><meta name="referrer" content="no-referrer">
<link href="https://fonts.googleapis.com/css2?family=Cairo:wght@700&family=IBM+Plex+Sans+Arabic:wght@400;600&display=swap" rel="stylesheet">
<style>
*{box-sizing:border-box}body{margin:0;background:#f7f3ee;color:#22161a;font:15px/1.6 "IBM Plex Sans Arabic",system-ui,sans-serif}
header{background:#0B1B36;color:#fff;padding:16px 20px}.in{max-width:1200px;margin:auto;display:flex;flex-wrap:wrap;gap:10px;align-items:center}
h1,h2{font-family:Cairo,sans-serif;margin:0;line-height:1.4}h1{font-size:22px}h2{font-size:19px}header p{margin:0;color:#E3C08E;font-size:14px}.sp{flex:1}
button{font:inherit;font-weight:600;min-height:40px;padding:0 14px;border-radius:9px;border:1px solid #d9cbbf;background:#fff;color:#22161a;cursor:pointer}
main{max-width:1200px;margin:auto;padding:18px 20px 50px}.k{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:12px;margin-bottom:16px}
.k div,section{background:#fff;border:1px solid #e6dcd3;border-radius:12px;padding:16px}.k div>span{color:#6f6266;font-size:14px}.k b{display:block;font-size:23px;color:#0B1B36}
section{margin-bottom:16px}.h{display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:8px}.sc{overflow-x:auto}
table{width:100%;border-collapse:collapse}th,td{text-align:start;padding:8px;border-bottom:1px solid #eee4db;vertical-align:top}th{color:#6f6266;font-size:13px;white-space:nowrap}td:first-child{white-space:nowrap}
.n{direction:ltr;unicode-bidi:isolate;font-variant-numeric:tabular-nums;white-space:nowrap;display:inline-block}summary{cursor:pointer;color:#0B1B36;font-weight:600;white-space:nowrap}
.f{min-height:32px;margin:2px;padding:0 10px;font-size:13px;color:#0B1B36}.end{text-align:center;padding:90px 20px}.m{color:#6f6266}
@media print{button,.f{display:none}body{background:#fff}section{break-inside:auto}}
</style></head><body><div id="app"></div>
<script>
const API = 'https://script.google.com/macros/s/AKfycbwndMQF-S5t2uDDqWlBNiCM70oE9Li8IgkUCRYSzN9K78rWW1KIl_1oJrtX9Pwq8r6Q/exec';
const T = ((location.hash + location.search).match(/[0-9a-f]{48}/) || [])[0];
let D = null, en = /^en/.test(navigator.language);
const api = b => fetch(API, { method: 'POST', body: JSON.stringify(b), credentials: 'omit' }).then(r => r.json());
const L = (a, e) => en ? e : a, app = document.getElementById('app');
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const n2 = v => Math.round((Number(String(v ?? '').replace(/,/g, '')) || 0) * 100) / 100;
const num = v => n2(v).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const M = (v, c) => ({ v: n2(v), h: \`<span class="n">\${num(v)} \${esc(c || D.cur)}</span>\` });
const dt = s => ({ v: s || '', h: \`<span class="n">\${s ? s.split('-').reverse().join('/') : ''}</span>\` });
const calc = i => { const sub = n2(i.items.reduce((s, x) => s + n2(x.qty) * n2(x.price), 0)), disc = Math.min(n2(i.discount), sub), tax = n2((sub - disc) * n2(i.tax) / 100), total = n2(sub - disc + tax), paid = i.status === 'paid' ? total : Math.min(n2(i.paidAmt), total); return { sub, disc, tax, total, paid, left: i.status === 'cancel' ? 0 : n2(total - paid) }; };
const today = new Date(Date.now() + 108e5).toISOString().slice(0, 10);
const st = i => i.returned ? L('مرتجعة', 'Returned') : i.status === 'sent' && i.due && i.due < today ? L('متأخرة', 'Overdue') : ({ draft: L('مسودة', 'Draft'), sent: L('مُرسلة', 'Sent'), paid: L('مدفوعة', 'Paid'), cancel: L('ملغاة', 'Void') })[i.status];
const sgn = e => (e.refund ? -1 : 1) * n2(e.amount), by = k => (a, b) => (a[k] || '').localeCompare(b[k] || '');
const files = l => ({ v: l.map(f => f.name).join(' | '), h: l.map(f => \`<button class="f" data-f="\${esc(f.id)}">\${esc(f.name)}</button>\`).join('') });
let csvs = [];
function sec(title, heads, rows) {
  const k = csvs.push([title, heads, rows]) - 1;
  return \`<section><div class="h"><h2>\${title}</h2><button data-c="\${k}">\${L('تنزيل CSV', 'Download CSV')}</button></div>\` + (rows.length ? \`<div class="sc"><table><thead><tr>\${heads.map(h => \`<th>\${h}</th>\`).join('')}</tr></thead><tbody>\${rows.map(r => \`<tr>\${r.map(c => \`<td>\${c && c.h != null ? c.h : esc(c)}</td>\`).join('')}</tr>\`).join('')}</tbody></table></div>\` : \`<p class="m">\${L('لا توجد بيانات.', 'No records.')}</p>\`) + '</section>';
}
const items = i => ({ v: i.items.map(x => \`\${x.desc} (\${x.qty} x \${x.price})\`).join(' | '), h: \`<details><summary>\${i.items.length} \${L('بند', 'item(s)')}</summary>\${i.items.map(x => \`<div>\${esc(x.desc)}: <span class="n">\${esc(x.qty)} × \${num(x.price)}</span></div>\`).join('')}\${i.notes ? \`<div class="m">\${esc(i.notes)}</div>\` : ''}</details>\` });
function end() { document.documentElement.dir = en ? 'ltr' : 'rtl'; app.innerHTML = \`<div class="end"><h1>\${L('هذا الرابط غير صالح أو انتهت مدته', 'This link is invalid or has expired')}</h1><p class="m">\${L('اطلب رابطاً جديداً من سهيل للعسل.', 'Ask Suhail Honey for a new link.')}</p></div>\`; }
function draw() {
  if (!D || Date.now() >= D.exp) return end();
  document.documentElement.lang = en ? 'en' : 'ar'; document.documentElement.dir = en ? 'ltr' : 'rtl'; csvs = [];
  const s = D.sections, inv = (D.invoices || []).filter(i => i.kind !== 'quote').sort(by('date')), q = (D.invoices || []).filter(i => i.kind === 'quote').sort(by('date'));
  const live = inv.filter(i => i.status !== 'cancel' && i.status !== 'draft'), sum = f => n2(live.reduce((a, i) => a + calc(i)[f], 0));
  let h = \`<header><div class="in"><div><h1>\${L('سهيل للعسل: عرض للقراءة فقط', 'Suhail Honey: view only')}</h1><p>\${L('ينتهي الرابط في', 'Link expires')} <span class="n">\${new Date(D.exp).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })}</span></p></div><span class="sp"></span><button id="lg">\${L('English', 'عربي')}</button><button id="pr">\${L('طباعة', 'Print')}</button></div></header><main>\`;
  if (s.invoices) {
    h += \`<div class="k"><div><span>\${L('إجمالي الفواتير', 'Total invoiced')}</span><b>\${M(sum('total')).h}</b></div><div><span>\${L('المدفوع', 'Paid')}</span><b>\${M(sum('paid')).h}</b></div><div><span>\${L('المتبقي', 'Outstanding')}</span><b>\${M(sum('left')).h}</b></div></div><p class="m">\${L('المجاميع لا تشمل المسودات والفواتير الملغاة والمرتجعة.', 'Totals leave out drafts, void invoices and returns.')}</p>\`;
    h += sec(L('الفواتير', 'Invoices'), [L('الرقم', 'No.'), L('العميل', 'Client'), L('المشروع', 'Project'), L('التاريخ', 'Date'), L('الاستحقاق', 'Due'), L('الحالة', 'Status'), L('البنود', 'Items'), L('المجموع', 'Subtotal'), L('الخصم', 'Discount'), L('الضريبة', 'Tax'), L('الإجمالي', 'Total'), L('المدفوع', 'Paid'), L('المتبقي', 'Outstanding')], inv.map(i => { const c = calc(i); return [i.number, i.client, i.project, dt(i.date), dt(i.due), st(i), items(i), M(c.sub), M(c.disc), M(c.tax), M(c.total), M(c.paid), M(c.left)]; }));
    if (q.length) h += sec(L('عروض الأسعار', 'Quotes'), [L('الرقم', 'No.'), L('العميل', 'Client'), L('المشروع', 'Project'), L('التاريخ', 'Date'), L('صالح حتى', 'Valid until'), L('البنود', 'Items'), L('الإجمالي', 'Total')], q.map(i => [i.number, i.client, i.project, dt(i.date), dt(i.due), items(i), M(calc(i).total)]));
  }
  if (s.profit) {
    const pr = inv.filter(i => i.status !== 'cancel').map(i => { const c = calc(i), l = i.items.filter(x => (x.desc || '').trim() || n2(x.price)); const sales = n2(c.sub - c.disc), cost = n2(l.reduce((a, x) => a + n2(x.qty) * n2(x.cost), 0)); return { i, sales, cost, miss: l.filter(x => x.cost == null).length }; });
    const T = f => n2(pr.reduce((a, x) => a + x[f], 0)), miss = T('miss');
    h += \`<div class="k"><div><span>\${L('المبيعات (بعد الخصم)', 'Sales (after discount)')}</span><b>\${M(T('sales')).h}</b></div><div><span>\${L('التكلفة', 'Cost')}</span><b>\${M(T('cost')).h}</b></div><div><span>\${L('ربح المبيعات', 'Sales profit')}</span><b>\${M(T('sales') - T('cost')).h}</b></div></div><p class="m">\${L('ربح المبيعات قبل خصم المصاريف الشهرية، ويشمل المسودات.', 'Sales profit is before monthly expenses and includes drafts.')}\${miss ? ' ' + L('بنود بدون تكلفة: ', 'Items with no cost recorded: ') + miss + L('، فالربح الحقيقي أقل.', ', so the real profit is lower.') : ''}</p>\`;
    h += sec(L('التكاليف والأرباح', 'Costs and profit'), [L('الرقم', 'No.'), L('التاريخ', 'Date'), L('العميل', 'Client'), L('المبيعات', 'Sales'), L('التكلفة', 'Cost'), L('الربح', 'Profit'), L('بنود بدون تكلفة', 'Items without cost')], pr.map(x => [x.i.number, dt(x.i.date), x.i.client, M(x.sales), M(x.cost), M(x.sales - x.cost), x.miss || '']));
  }
  if (s.projects) {
    h += sec(L('ملفات المشاريع', 'Project files'), [L('المشروع', 'Project'), L('العميل', 'Client'), L('الميزانية', 'Budget'), L('المصروف', 'Spent'), L('المتبقي', 'Remaining'), L('المستندات', 'Documents')], D.projects.map(p => { const g = inv.filter(i => i.groupId === p.id && i.status !== 'cancel'), b = g.length ? g.reduce((a, i) => a + calc(i).total, 0) : n2(p.budget), x = p.expenses.reduce((a, e) => a + sgn(e), 0); return [p.name, p.client, M(b), M(x), M(b - x), files(p.docs)]; }));
    h += sec(L('مصاريف المشاريع', 'Project expenses'), [L('المشروع', 'Project'), L('التاريخ', 'Date'), L('البند', 'Item'), L('دفع بواسطة', 'Paid by'), L('التصنيف', 'Category'), L('طريقة الدفع', 'Method'), L('المبلغ', 'Amount'), L('الإيصالات', 'Receipts')], D.projects.flatMap(p => p.expenses.slice().sort(by('date')).map(e => [p.name, dt(e.date), (e.refund ? L('[مرتجع] ', '[refund] ') : '') + e.desc, e.payer, e.cat, e.method, M(sgn(e)), files(e.files)])));
  }
  if (s.staff) h += sec(L('المصاريف الشهرية', 'Monthly expenses'), [L('التاريخ', 'Date'), L('دفع بواسطة', 'Paid by'), L('البند', 'Item'), L('التصنيف', 'Category'), L('طريقة الدفع', 'Method'), L('المبلغ', 'Amount'), L('الحالة', 'Status'), L('الإيصالات', 'Receipts')], D.staff.sort(by('date')).map(e => [dt(e.date), e.person, e.desc, e.cat, e.method, M(e.amount, e.currency), e.settled ? L('تم تعويضه', 'Reimbursed') : L('غير معوَّض', 'Not reimbursed'), files(e.files)]));
  if (s.debts) h += sec(L('الديون', 'Debts'), [L('النوع', 'Type'), L('الجهة', 'Party'), L('الوصف', 'Description'), L('التاريخ', 'Date'), L('الاستحقاق', 'Due'), L('المبلغ', 'Amount'), L('المدفوع', 'Paid'), L('المتبقي', 'Remaining')], D.debts.map(d => { const p = n2(d.payments.reduce((a, x) => a + n2(x.amount), 0)); return [d.kind === 'owed' ? L('لنا', 'Owed to us') : L('علينا', 'We owe'), d.party, d.desc, dt(d.date), dt(d.due), M(d.amount, d.currency), M(p, d.currency), M(n2(d.amount) - p, d.currency)]; }));
  app.innerHTML = h + '</main>';
}
function save(blob, name) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.append(a); a.click(); a.remove(); }
app.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.id === 'lg') { en = !en; return draw(); }
  if (b.id === 'pr') return print();
  if (b.id === 'rt') return load();
  if (b.dataset.c) { const [t, hd, rows] = csvs[b.dataset.c], q = v => { v = String(v && v.h != null ? v.v : v ?? ''); if (/^[=+@\\t]|^-(?![\\d.]+$)/.test(v)) v = "'" + v; return '"' + v.replace(/"/g, '""') + '"'; }; return save(new Blob(['\\ufeff' + [hd, ...rows].map(r => r.map(q).join(',')).join('\\r\\n')], { type: 'text/csv' }), t + '.csv'); }
  if (b.dataset.f) { const t = b.textContent; b.disabled = true; b.textContent = L('جارٍ التحميل…', 'Loading…'); const done = x => { b.disabled = false; b.textContent = x; };
    api({ t: T, f: b.dataset.f }).then(r => { if (!r.ok) throw new Error(r.error); const f = r.file; save(new Blob([Uint8Array.from(atob(f.b64), c => c.charCodeAt(0))], { type: f.mime }), f.name); done(t); }).catch(x => { x.message === 'expired' ? end() : done(L('تعذّر التنزيل، حاول مرة أخرى', 'Download failed, try again')); }); }
});
function note(h) { document.documentElement.dir = en ? 'ltr' : 'rtl'; app.innerHTML = '<div class="end">' + h + '</div>'; }
function load() {
  if (!T) return end();
  note('<p class="m">' + L('جارٍ تحميل البيانات…', 'Loading…') + '</p>');
  api({ t: T }).then(r => { if (!r.ok) { if (r.error === 'expired') return end(); throw new Error(r.error); } D = r.data; en = D.lang === 'en'; draw(); })
    .catch(() => note('<h1>' + L('تعذّر تحميل البيانات', "Couldn't load the data") + '</h1><p class="m">' + L('تحقق من اتصال الإنترنت ثم حاول مرة أخرى.', 'Check your internet connection and try again.') + '</p><button id="rt">' + L('حاول مرة أخرى', 'Try again') + '</button>'));
}
addEventListener('hashchange', () => location.reload());
load(); setInterval(() => { if (D && Date.now() >= D.exp) end(); }, 20000);
</script></body></html>
`
