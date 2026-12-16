import type { ReactNode } from "react";

/** Renders simple article text: "## " headings, "- " or "1. " list lines, **bold**, blank lines between paragraphs. */
function inline(t: string): ReactNode[] {
  return t.split(/(\*\*[^*]+\*\*)/g).map((part, i) =>
    part.startsWith("**") && part.endsWith("**") ? (
      <strong key={i} className="font-semibold text-cream">{part.slice(2, -2)}</strong>
    ) : (
      part
    ),
  );
}

export function PostBody({ text }: { text: string }) {
  const blocks = text.replace(/\r/g, "").split(/\n{2,}/);
  return (
    <div className="space-y-5 text-lg leading-loose text-cream/85">
      {blocks.map((b, i) => {
        const lines = b.split("\n").filter((l) => l.trim());
        if (!lines.length) return null;
        if (lines.length === 1 && lines[0].startsWith("## ")) {
          return <h2 key={i} className="pt-4 font-display text-2xl text-goldhi md:text-3xl">{lines[0].slice(3)}</h2>;
        }
        if (lines[0].startsWith("## ")) {
          return (
            <div key={i} className="space-y-4">
              <h2 className="pt-4 font-display text-2xl text-goldhi md:text-3xl">{lines[0].slice(3)}</h2>
              <PostBody text={lines.slice(1).join("\n")} />
            </div>
          );
        }
        if (lines.every((l) => /^- /.test(l))) {
          return (
            <ul key={i} className="list-disc space-y-2 ps-6 marker:text-gold">
              {lines.map((l, j) => <li key={j}>{inline(l.slice(2))}</li>)}
            </ul>
          );
        }
        if (lines.every((l) => /^\d+\. /.test(l))) {
          return (
            <ol key={i} className="list-decimal space-y-2 ps-6 marker:text-gold">
              {lines.map((l, j) => <li key={j}>{inline(l.replace(/^\d+\. /, ""))}</li>)}
            </ol>
          );
        }
        return <p key={i}>{inline(lines.join(" "))}</p>;
      })}
    </div>
  );
}
