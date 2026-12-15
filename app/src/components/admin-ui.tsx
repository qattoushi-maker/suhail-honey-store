import type { ReactNode } from "react";
import { useLang } from "../lib/i18n";
import { pick, type Lang } from "../lib/site";

export function useA() {
  const lang = useLang();
  return (ar: string, en: string) => pick(lang, ar, en);
}

export const aInput =
  "w-full rounded-lg border border-gold/20 bg-ground px-3 py-2 text-sm text-cream placeholder:text-muted/70 focus:border-gold focus:outline-none";

export function Card({ title, children, actions }: { title?: string; children: ReactNode; actions?: ReactNode }) {
  return (
    <section className="rounded-2xl border border-gold/15 bg-navy p-5">
      {title || actions ? (
        <div className="mb-4 flex items-center justify-between gap-3">
          {title ? <h2 className="text-base font-semibold text-gold">{title}</h2> : <span />}
          {actions}
        </div>
      ) : null}
      {children}
    </section>
  );
}

export function Stat({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="rounded-2xl border border-gold/15 bg-navy p-5">
      <p className="text-sm text-muted">{label}</p>
      <p className="mt-2 text-2xl font-semibold tabular-nums text-cream">{value}</p>
      {sub ? <p className="mt-1 text-xs text-muted">{sub}</p> : null}
    </div>
  );
}

export function L({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs text-muted">{label}</span>
      {children}
    </label>
  );
}

export function Btn({
  children,
  onClick,
  type = "button",
  tone = "gold",
  disabled,
}: {
  children: ReactNode;
  onClick?: () => void;
  type?: "button" | "submit";
  tone?: "gold" | "ghost" | "danger";
  disabled?: boolean;
}) {
  const cls =
    tone === "gold"
      ? "bg-gold text-ground hover:bg-goldhi"
      : tone === "danger"
        ? "border border-red-400/40 text-red-300 hover:bg-red-400/10"
        : "border border-gold/30 text-cream hover:border-gold";
  return (
    <button type={type} onClick={onClick} disabled={disabled} className={`rounded-lg px-4 py-2 text-sm font-medium transition active:translate-y-[1px] disabled:opacity-50 ${cls}`}>
      {children}
    </button>
  );
}

export function Empty({ text }: { text: string }) {
  return <p className="py-8 text-center text-sm text-muted">{text}</p>;
}

export function Skeleton() {
  return (
    <div className="space-y-3">
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className="h-12 animate-pulse rounded-lg bg-surface" />
      ))}
    </div>
  );
}

export function fmtDate(s: string, lang: Lang) {
  try {
    return new Date(s.replace(" ", "T") + "Z").toLocaleString(lang === "ar" ? "ar-QA-u-nu-latn" : "en-GB", {
      timeZone: "Asia/Qatar",
      dateStyle: "medium",
      timeStyle: "short",
    });
  } catch {
    return s;
  }
}

export function downloadCsv(name: string, rows: (string | number)[][]) {
  const csv = rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\n");
  const blob = new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}
