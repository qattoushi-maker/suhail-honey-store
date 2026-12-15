import { createFileRoute } from "@tanstack/react-router";
import { all } from "../lib/db.server";
import { SITE_URL } from "../lib/site";

export const Route = createFileRoute("/sitemap.xml")({
  server: {
    handlers: {
      GET: async () => {
        const today = new Date().toISOString().split("T")[0];
        const pages = ["/", "/c/honey", "/c/beauty", "/c/special", "/shop", "/gift", "/quiz", "/contact", "/track",
          "/info/about", "/info/delivery", "/info/returns", "/info/payments", "/info/faq", "/info/privacy", "/info/terms"];
        let products: { slug: string }[] = [];
        try {
          products = await all<{ slug: string }>("SELECT slug FROM products WHERE active = 1");
        } catch {
          products = [];
        }
        const urls = [...pages, ...products.map((p) => `/p/${p.slug}`)];
        const xml = [
          '<?xml version="1.0" encoding="UTF-8"?>',
          '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
          ...urls.map((u) => `  <url><loc>${SITE_URL}${u === "/" ? "/" : u}</loc><lastmod>${today}</lastmod></url>`),
          "</urlset>",
        ].join("\n");
        return new Response(xml, { headers: { "Content-Type": "application/xml; charset=utf-8", "Cache-Control": "public, max-age=3600" } });
      },
    },
  },
});
