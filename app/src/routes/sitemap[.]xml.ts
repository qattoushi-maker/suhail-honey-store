import { createFileRoute } from "@tanstack/react-router";
import { all } from "../lib/db.server";
import { SITE_URL } from "../lib/site";

export const Route = createFileRoute("/sitemap.xml")({
  server: {
    handlers: {
      GET: async () => {
        const today = new Date().toISOString().split("T")[0];
        const pages = ["/", "/c/honey", "/c/beauty", "/c/special", "/shop", "/gift", "/vip-gifts", "/corporate-gifts", "/quiz", "/contact", "/special-request", "/blog",
          "/info/about", "/info/delivery", "/info/returns", "/info/payments", "/info/faq", "/info/privacy", "/info/terms"];
        let products: { slug: string }[] = [];
        try {
          products = await all<{ slug: string }>("SELECT slug FROM products WHERE active = 1");
        } catch {
          products = [];
        }
        let posts: { slug: string }[] = [];
        try {
          posts = await all<{ slug: string }>("SELECT slug FROM posts WHERE published = 1");
        } catch {
          posts = [];
        }
        const urls = [...pages, ...products.map((p) => `/p/${p.slug}`), ...posts.map((p) => `/blog/${p.slug}`)];
        const xml = [
          '<?xml version="1.0" encoding="UTF-8"?>',
          '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">',
          ...urls.flatMap((u) => {
            const ar = `${SITE_URL}${u}`;
            const en = `${ar}?lang=en`;
            const alt = `<xhtml:link rel="alternate" hreflang="ar" href="${ar}"/><xhtml:link rel="alternate" hreflang="en" href="${en}"/><xhtml:link rel="alternate" hreflang="x-default" href="${ar}"/>`;
            const pr = u === "/" ? "1.0" : u.startsWith("/c/") ? "0.9" : u.startsWith("/p/") ? "0.8" : u.startsWith("/blog") ? "0.7" : "0.5";
            return [
              `  <url><loc>${ar}</loc><lastmod>${today}</lastmod><priority>${pr}</priority>${alt}</url>`,
              `  <url><loc>${en.replace(/&/g, "&amp;")}</loc><lastmod>${today}</lastmod><priority>${pr}</priority>${alt}</url>`,
            ];
          }),
          "</urlset>",
        ].join("\n");
        return new Response(xml, { headers: { "Content-Type": "application/xml; charset=utf-8", "Cache-Control": "public, max-age=3600" } });
      },
    },
  },
});
