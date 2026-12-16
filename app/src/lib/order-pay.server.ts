import { first, run } from "./db.server";
import { notifyOwner } from "./notify.server";

export type PayOrderRow = { id: number; number: string; total: number; payment_status: string; pay_test: number; name: string; phone: string; currency: string; total_local: number };

export async function findOrder(ref: string, invoiceId = "") {
  return first<PayOrderRow>(
    "SELECT id, number, total, payment_status, pay_test, name, phone, currency, total_local FROM orders WHERE number = ? OR (? != '' AND pay_invoice = ?)",
    ref,
    invoiceId,
    invoiceId,
  );
}

/** Marks an order paid once (idempotent) and emails the owner. */
export async function markPaid(o: PayOrderRow, paymentId: string, invoiceId: string) {
  if (o.payment_status === "paid") return;
  const res = await run(
    "UPDATE orders SET payment_status = 'paid', payment = 'card', pay_ref = ?, pay_invoice = ?, paid_at = datetime('now'), updated_at = datetime('now') WHERE id = ? AND payment_status != 'paid'",
    paymentId,
    invoiceId,
    o.id,
  );
  if (!res.meta.changes) return;
  await run("INSERT INTO order_events (order_id, status, note, by_name) VALUES (?, 'new', ?, 'payment')", o.id, `paid ${paymentId}`);
  await notifyOwner(`${o.pay_test ? "[TEST] " : ""}تم الدفع ${o.number} | ${o.total} QAR`, [
    "تم دفع الطلب بالبطاقة | Order paid by card",
    `${o.number} | ${o.total} QAR`,
    `${o.name} | ${o.phone}`,
    `MyFatoorah: ${paymentId}`,
  ]);
}
