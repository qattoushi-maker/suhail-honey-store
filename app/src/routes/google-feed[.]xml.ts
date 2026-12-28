import { createFileRoute } from "@tanstack/react-router";
import { all, attachVariants, getSettings } from "../lib/db.server";
import { SITE_URL, type Product } from "../lib/site";

/** Google Merchant Center product feed. Arabic by default, English with ?lang=en. */
export const Route = createFileRoute("/google-feed.xml")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const en = new URL(request.url).searchParams.get("lang") === "en";
        const esc = (t: string) => t.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" })[c] as string);
        const abs = (u: string) => (u.startsWith("http") ? u : `${SITE_URL}${u}`);
        let items: string[] = [];
        try {
          const s = await getSettings();
          const soon = new Set<string>(s.comingSoon ?? []);
          const rows = await all<Omit<Product, "variants">>("SELECT * FROM products WHERE active = 1 AND COALESCE(deleted, 0) = 0 AND image != '' ORDER BY category, sort, id");
          const products = (await attachVariants(rows)).filter((p) => !soon.has(p.category) && p.variants.length);
          items = products.flatMap((p) => {
            const name = en ? p.name_en || p.name_ar : p.name_ar;
            const desc = ((en ? p.desc_en : p.desc_ar) || name).replace(/\s+/g, " ").slice(0, 4900);
            const extra = (p.gallery ?? "").split("\n").map((x) => x.trim()).filter(Boolean).slice(0, 5);
            const multi = p.variants.length > 1;
            return p.variants.map((v) => {
              const label = en ? v.label_en : v.label_ar;
              const sale = v.compare_at && v.compare_at > v.price;
              return [
                "<item>",
                `<g:id>${esc(v.sku || `SUHAIL-${v.id}`)}</g:id>`,
                multi ? `<g:item_group_id>${esc(p.slug)}</g:item_group_id>` : "",
                `<g:title>${esc(`${name}${label ? ` ${label}` : ""}`.slice(0, 150))}</g:title>`,
                `<g:description>${esc(desc)}</g:description>`,
                `<g:link>${esc(`${SITE_URL}/p/${p.slug}${en ? "?lang=en" : ""}`)}</g:link>`,
                `<g:image_link>${esc(abs(p.image))}</g:image_link>`,
                ...extra.map((x) => `<g:additional_image_link>${esc(abs(x))}</g:additional_image_link>`),
                `<g:availability>${v.stock > 0 ? "in_stock" : "out_of_stock"}</g:availability>`,
                `<g:price>${(sale ? v.compare_at! : v.price).toFixed(2)} QAR</g:price>`,
                sale ? `<g:sale_price>${v.price.toFixed(2)} QAR</g:sale_price>` : "",
                "<g:brand>Suhail</g:brand>",
                "<g:condition>new</g:condition>",
                "<g:identifier_exists>no</g:identifier_exists>",
                label ? `<g:size>${esc(label)}</g:size>` : "",
                "</item>",
              ].filter(Boolean).join("");
            });
          });
        } catch {
          items = [];
        }
        const xml = [
          '<?xml version="1.0" encoding="UTF-8"?>',
          '<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0"><channel>',
          `<title>${en ? "Suhail Honey" : "سهيل للعسل"}</title><link>${SITE_URL}</link><description>${en ? "Suhail Honey products" : "منتجات سهيل للعسل"}</description>`,
          ...items,
          "</channel></rss>",
        ].join("\n");
        return new Response(xml, { headers: { "Content-Type": "application/xml; charset=utf-8", "Cache-Control": "public, max-age=3600" } });
      },
    },
  },
});
