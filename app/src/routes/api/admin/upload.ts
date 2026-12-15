import { createFileRoute } from "@tanstack/react-router";
import { ADMIN_COOKIE, cookieFromHeader, sessionUserIdFromToken } from "../../../lib/auth.server";
import { bindings } from "../../../lib/bindings.server";
import { first } from "../../../lib/db.server";

const TYPES: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };

export const Route = createFileRoute("/api/admin/upload")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const token = cookieFromHeader(request.headers.get("cookie"), ADMIN_COOKIE);
        const uid = await sessionUserIdFromToken("admin", token);
        const admin = uid ? await first<{ active: number }>("SELECT active FROM admins WHERE id = ?", uid) : null;
        if (!admin || !admin.active) return Response.json({ ok: false, error: "not_authorized" }, { status: 401 });
        const kv = bindings().KV;
        if (!kv) return Response.json({ ok: false, error: "no_storage" }, { status: 500 });
        const form = await request.formData();
        const file = form.get("file");
        if (!(file instanceof File)) return Response.json({ ok: false, error: "missing_file" }, { status: 400 });
        const ext = TYPES[file.type];
        if (!ext) return Response.json({ ok: false, error: "bad_type" }, { status: 400 });
        if (file.size > 5 * 1024 * 1024) return Response.json({ ok: false, error: "too_big" }, { status: 400 });
        const key = `products/${crypto.randomUUID()}.${ext}`;
        await kv.put(key, await file.arrayBuffer(), { metadata: { contentType: file.type } });
        return Response.json({ ok: true, url: `/media/${key}` });
      },
    },
  },
});
