import { createFileRoute } from "@tanstack/react-router";
import { bindings } from "../lib/bindings.server";

export const Route = createFileRoute("/media/$")({
  server: {
    handlers: {
      GET: async ({ params }) => {
        const key = (params as { _splat?: string })._splat ?? "";
        if (!/^products\/[a-f0-9-]+\.(jpg|png|webp)$/.test(key)) return new Response("Not found", { status: 404 });
        const obj = await bindings().KV?.getWithMetadata<{ contentType?: string }>(key, "arrayBuffer");
        if (!obj || !obj.value) return new Response("Not found", { status: 404 });
        return new Response(obj.value, {
          headers: {
            "Content-Type": obj.metadata?.contentType ?? "image/jpeg",
            "Cache-Control": "public, max-age=31536000, immutable",
          },
        });
      },
    },
  },
});
