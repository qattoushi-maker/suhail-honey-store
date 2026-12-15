import { createFileRoute } from "@tanstack/react-router";
import { first, run } from "../../../lib/db.server";
import { notifyOwner } from "../../../lib/notify.server";
import { mfConfig, paymentStatus, type MfStatus } from "../../../lib/payments.server";

type OrderRow = { id: number; number: string; total: number; payment_status: string; pay_test: number; name: string; phone: string };

export const Route = createFileRoute("/api/pay/return")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const url = new URL(request.url);
        const paymentId = url.searchParams.get("paymentId") || url.searchParams.get("Id") || "";
        const home = `${url.origin}/`;
        if (!paymentId) return Response.redirect(home, 302);

        // Ask the live account first, then the sandbox (sandbox only counts for test orders).
        let st: MfStatus | null = null;
        let fromTest = false;
        const live = await mfConfig(false);
        if (live) st = await paymentStatus(live, paymentId, "PaymentId").catch(() => null);
        if (!st) {
          const test = await mfConfig(true);
          if (test?.test) {
            st = await paymentStatus(test, paymentId, "PaymentId").catch(() => null);
            fromTest = !!st;
          }
        }
        if (!st) return Response.redirect(home, 302);

        const o = await first<OrderRow>(
          "SELECT id, number, total, payment_status, pay_test, name, phone FROM orders WHERE number = ? OR pay_invoice = ?",
          st.reference,
          st.invoiceId,
        );
        if (!o) return Response.redirect(home, 302);
        const back = `${url.origin}/order/${encodeURIComponent(o.number)}`;
        if (fromTest !== !!o.pay_test) return Response.redirect(`${back}?pay=failed`, 302);

        if (st.paid && Math.abs(st.value - o.total) < 0.01) {
          if (o.payment_status !== "paid") {
            const res = await run(
              "UPDATE orders SET payment_status = 'paid', payment = 'card', pay_ref = ?, pay_invoice = ?, paid_at = datetime('now'), updated_at = datetime('now') WHERE id = ? AND payment_status != 'paid'",
              st.paymentId,
              st.invoiceId,
              o.id,
            );
            if (res.meta.changes) {
              await run("INSERT INTO order_events (order_id, status, note, by_name) VALUES (?, 'new', ?, 'payment')", o.id, `paid ${st.paymentId}`);
              await notifyOwner(`${o.pay_test ? "[TEST] " : ""}تم الدفع ${o.number} | ${o.total} QAR`, [
                `تم دفع الطلب بالبطاقة | Order paid by card`,
                `${o.number} | ${o.total} QAR`,
                `${o.name} | ${o.phone}`,
                `MyFatoorah: ${st.paymentId}`,
              ]);
            }
          }
          return Response.redirect(`${back}?pay=ok`, 302);
        }
        return Response.redirect(`${back}?pay=failed`, 302);
      },
    },
  },
});
