import { createFileRoute } from "@tanstack/react-router";
import { bindings } from "../../lib/bindings.server";

// A customer's photo or video for the screen inside a VVIP box.
// Stored in KV (max 25 MB) under an unguessable id, kept for 180 days.
const MAX = 25 * 1024 * 1024;
const OK = /^(image\/(jpeg|png|webp|heic|heif|gif)|video\/(mp4|quicktime|webm|x-m4v|3gpp))$/;

export const Route = createFileRoute("/api/gift-media")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const kv = bindings().KV;
        const h = { "Content-Type": "application/json", "Cache-Control": "no-store" };
        if (!kv) return new Response('{"error":"storage"}', { status: 500, headers: h });
        const type = (request.headers.get("content-type") || "").split(";")[0].trim().toLowerCase();
        if (!OK.test(type)) return new Response('{"error":"type"}', { status: 415, headers: h });
        const len = Number(request.headers.get("content-length") || 0);
        if (len > MAX) return new Response('{"error":"size"}', { status: 413, headers: h });
        const buf = await request.arrayBuffer();
        if (!buf.byteLength || buf.byteLength > MAX) return new Response('{"error":"size"}', { status: 413, headers: h });
        const id = crypto.randomUUID().replace(/-/g, "");
        const name = (request.headers.get("x-file-name") || "").slice(0, 120);
        await kv.put(`gm:${id}`, buf, { expirationTtl: 180 * 86400, metadata: { type, name, size: buf.byteLength } });
        return new Response(JSON.stringify({ ok: true, url: `/api/gift-media?id=${id}` }), { headers: h });
      },
      GET: async ({ request }) => {
        const kv = bindings().KV;
        const id = new URL(request.url).searchParams.get("id") || "";
        if (!kv || !/^[a-f0-9]{32}$/.test(id)) return new Response("not found", { status: 404 });
        const r = await kv.getWithMetadata<{ type: string; name: string }>(`gm:${id}`, "arrayBuffer");
        if (!r.value) return new Response("not found", { status: 404 });
        const n = (r.metadata?.name || "vvip-screen").replace(/[^\w.\- ]+/g, "_");
        return new Response(r.value, {
          headers: { "Content-Type": r.metadata?.type || "application/octet-stream", "Content-Disposition": `inline; filename="${n}"`, "Cache-Control": "private, max-age=3600", "X-Robots-Tag": "noindex" },
        });
      },
    },
  },
});
