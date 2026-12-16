// Live delivery tracking: a driver page shares its position, customers watch it on a map.
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { requireAdmin } from "./auth.server";
import { all, first, run } from "./db.server";
import { ensureTrackToken, newToken } from "./delivery.server";
import { SITE_URL } from "./site";

const Token = z.string().regex(/^[A-Za-z0-9]{16,40}$/);
const FRESH_MIN = 15;

function fresh(at: string) {
  if (!at) return false;
  const ms = Date.parse(at.replace(" ", "T") + (at.endsWith("Z") ? "" : "Z"));
  return Number.isFinite(ms) && Date.now() - ms < FRESH_MIN * 60_000;
}

// ---------- admin ----------
export const adminDeliveryLinks = createServerFn({ method: "POST" })
  .inputValidator(z.object({ id: z.number().int().positive() }))
  .handler(async ({ data }) => {
    await requireAdmin();
    const o = await first<{ id: number; driver_token: string }>("SELECT id, driver_token FROM orders WHERE id = ?", data.id);
    if (!o) return null;
    let driver = o.driver_token;
    if (!driver) {
      driver = newToken(24);
      await run("UPDATE orders SET driver_token = ? WHERE id = ?", driver, o.id);
    }
    const track = await ensureTrackToken(o.id);
    return { driverUrl: `${SITE_URL}/driver/${driver}`, trackUrl: `${SITE_URL}/t/${track}` };
  });

export const adminSetTrackingNo = createServerFn({ method: "POST" })
  .inputValidator(z.object({ id: z.number().int().positive(), tracking_no: z.string().trim().max(60) }))
  .handler(async ({ data }) => {
    await requireAdmin();
    await run("UPDATE orders SET tracking_no = ?, updated_at = datetime('now') WHERE id = ?", data.tracking_no, data.id);
    return { ok: true };
  });

// ---------- driver ----------
type DriverRow = {
  id: number; number: string; name: string; phone: string; zone: string; address: string; city: string; notes: string; slot: string;
  status: string; total: number; payment: string; payment_status: string; dest_lat: number | null; dest_lng: number | null;
};

export const driverInfo = createServerFn({ method: "POST" })
  .inputValidator(z.object({ token: Token }))
  .handler(async ({ data }) => {
    const o = await first<DriverRow>(
      "SELECT id, number, name, phone, zone, address, city, notes, slot, status, total, payment, payment_status, dest_lat, dest_lng FROM orders WHERE driver_token = ?",
      data.token,
    );
    if (!o) return null;
    const items = await all<{ name: string; variant_label: string; qty: number }>(
      "SELECT name, variant_label, qty FROM order_items WHERE order_id = ? AND variant_id > 0",
      o.id,
    );
    const { id: _id, ...order } = o;
    return { order, items, collect: o.payment === "cod" && o.payment_status !== "paid" ? o.total : 0 };
  });

export const driverPing = createServerFn({ method: "POST" })
  .inputValidator(z.object({ token: Token, lat: z.number().min(-90).max(90), lng: z.number().min(-180).max(180) }))
  .handler(async ({ data }) => {
    const o = await first<{ id: number; status: string }>("SELECT id, status FROM orders WHERE driver_token = ?", data.token);
    if (!o) return { ok: false };
    if (o.status === "delivered" || o.status === "cancelled" || o.status === "returned") return { ok: false, done: true };
    await run("UPDATE orders SET driver_lat = ?, driver_lng = ?, driver_at = datetime('now') WHERE id = ?", data.lat, data.lng, o.id);
    if (o.status !== "out_for_delivery") {
      await run("UPDATE orders SET status = 'out_for_delivery', updated_at = datetime('now') WHERE id = ?", o.id);
      await run("INSERT INTO order_events (order_id, status, note, by_name) VALUES (?, 'out_for_delivery', '', 'driver')", o.id);
    }
    return { ok: true };
  });

export const driverDelivered = createServerFn({ method: "POST" })
  .inputValidator(z.object({ token: Token }))
  .handler(async ({ data }) => {
    const o = await first<{ id: number; status: string }>("SELECT id, status FROM orders WHERE driver_token = ?", data.token);
    if (!o || o.status === "cancelled" || o.status === "returned") return { ok: false };
    if (o.status !== "delivered") {
      await run("UPDATE orders SET status = 'delivered', updated_at = datetime('now') WHERE id = ?", o.id);
      await run("INSERT INTO order_events (order_id, status, note, by_name) VALUES (?, 'delivered', '', 'driver')", o.id);
    }
    return { ok: true };
  });

// ---------- customer ----------
type TrackRow = {
  id: number; number: string; name: string; status: string; zone: string; address: string; country: string;
  driver_lat: number | null; driver_lng: number | null; driver_at: string; dest_lat: number | null; dest_lng: number | null; tracking_no: string; created_at: string;
};

export const liveTrack = createServerFn({ method: "POST" })
  .inputValidator(z.object({ token: Token }))
  .handler(async ({ data }) => {
    const o = await first<TrackRow>(
      "SELECT id, number, name, status, zone, address, country, driver_lat, driver_lng, driver_at, dest_lat, dest_lng, tracking_no, created_at FROM orders WHERE track_token = ?",
      data.token,
    );
    if (!o) return null;
    const events = await all<{ status: string; at: string }>("SELECT status, at FROM order_events WHERE order_id = ? ORDER BY id", o.id);
    const live = o.status === "out_for_delivery" && o.driver_lat != null && fresh(o.driver_at);
    return {
      number: o.number,
      firstName: o.name.split(" ")[0] ?? "",
      status: o.status,
      zone: o.zone,
      country: o.country || "QA",
      trackingNo: o.tracking_no,
      events,
      driver: live ? { lat: o.driver_lat as number, lng: o.driver_lng as number, at: o.driver_at } : null,
      dest: o.dest_lat != null && o.dest_lng != null ? { lat: o.dest_lat, lng: o.dest_lng } : null,
    };
  });
