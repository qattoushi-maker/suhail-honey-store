// Admin-only delivery tracking: the person delivering shares their position from the admin panel.
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { requireAdmin } from "./auth.server";
import { all, first, run } from "./db.server";

export type DeliveryRow = {
  id: number; number: string; name: string; phone: string; zone: string; address: string; notes: string; slot: string;
  status: string; total: number; payment: string; payment_status: string; created_at: string;
  driver_lat: number | null; driver_lng: number | null; driver_at: string; driver_name: string;
};

export const adminDeliveries = createServerFn({ method: "GET" }).handler(async () => {
  await requireAdmin();
  const rows = await all<DeliveryRow>(
    `SELECT id, number, name, phone, zone, address, notes, slot, status, total, payment, payment_status, created_at,
            driver_lat, driver_lng, driver_at, driver_name
       FROM orders
      WHERE (country = '' OR country = 'QA' OR country IS NULL)
        AND (status IN ('confirmed', 'preparing', 'out_for_delivery')
             OR (status = 'new' AND payment = 'cod')
             OR (status = 'delivered' AND updated_at > datetime('now', '-1 day')))
      ORDER BY CASE status WHEN 'out_for_delivery' THEN 0 WHEN 'preparing' THEN 1 WHEN 'confirmed' THEN 2 WHEN 'new' THEN 3 ELSE 4 END, id DESC
      LIMIT 100`,
  );
  return rows;
});

export const adminDriverPing = createServerFn({ method: "POST" })
  .inputValidator(z.object({ id: z.number().int().positive(), lat: z.number().min(-90).max(90), lng: z.number().min(-180).max(180) }))
  .handler(async ({ data }) => {
    const admin = await requireAdmin();
    const o = await first<{ id: number; status: string }>("SELECT id, status FROM orders WHERE id = ?", data.id);
    if (!o) return { ok: false, done: true };
    if (o.status === "delivered" || o.status === "cancelled" || o.status === "returned") return { ok: false, done: true };
    await run(
      "UPDATE orders SET driver_lat = ?, driver_lng = ?, driver_at = datetime('now'), driver_name = ? WHERE id = ?",
      data.lat, data.lng, admin.name, o.id,
    );
    if (o.status !== "out_for_delivery") {
      await run("UPDATE orders SET status = 'out_for_delivery', updated_at = datetime('now') WHERE id = ?", o.id);
      await run("INSERT INTO order_events (order_id, status, note, by_name) VALUES (?, 'out_for_delivery', '', ?)", o.id, admin.name);
    }
    return { ok: true, done: false };
  });
