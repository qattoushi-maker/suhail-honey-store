import { getSecrets, getSettings } from "./db.server";

/** Sends an email to the shop owner through Resend, if a key is saved. Never throws. */
export async function notifyOwner(subject: string, lines: string[], opts: { replyTo?: string; to?: string } = {}): Promise<boolean> {
  try {
    const [sec, set] = await Promise.all([getSecrets(), getSettings()]);
    const to = opts.to || sec.notifyEmail || set.email;
    if (!sec.resendKey || !to) return false;
    const esc = (t: string) => t.replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c] as string);
    const html = `<div dir="auto" style="font-family:Arial,sans-serif;font-size:15px;line-height:1.7">${lines.map((l) => `<div>${esc(l)}</div>`).join("")}</div>`;
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 8000);
    const r = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${sec.resendKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: "Suhail Store <onboarding@resend.dev>", to: [to], subject, html, text: lines.join("\n"), ...(opts.replyTo ? { reply_to: opts.replyTo } : {}) }),
      signal: ctrl.signal,
    }).finally(() => clearTimeout(timer));
    return r.ok;
  } catch {
    return false;
  }
}
