import { createFileRoute } from "@tanstack/react-router";
import { findOrder, markPaid } from "../../../lib/order-pay.server";
import { mfConfig, paymentResultV3, paymentStatus, type MfConfig, type PayCheck } from "../../../lib/payments.server";

async function lookup(cfg: MfConfig, paymentId: string): Promise<PayCheck | null> {
  const v3 = await paymentResultV3(cfg, paymentId).catch(() => null);
  if (v3 && (v3.reference || v3.invoiceId)) return v3;
  const v2 = await paymentStatus(cfg, paymentId, "PaymentId").catch(() => null);
  if (!v2) return null;
  return { paid: v2.paid, amount: v2.value, currency: "QAR", paymentId: v2.paymentId, invoiceId: v2.invoiceId, reference: v2.reference };
}

export const Route = createFileRoute("/api/pay/return")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const url = new URL(request.url);
        const paymentId = url.searchParams.get("paymentId") || url.searchParams.get("Id") || "";
        const home = `${url.origin}/`;
        if (!paymentId) return Response.redirect(home, 302);

        // Live account first; the sandbox only counts for test orders.
        let st: PayCheck | null = null;
        let fromTest = false;
        const live = await mfConfig(false);
        if (live) st = await lookup(live, paymentId);
        if (!st) {
          const test = await mfConfig(true);
          if (test?.test) {
            st = await lookup(test, paymentId);
            fromTest = !!st;
          }
        }
        if (!st) return Response.redirect(home, 302);
        const o = await findOrder(st.reference, st.invoiceId);
        if (!o) return Response.redirect(home, 302);
        const back = `${url.origin}/order/${encodeURIComponent(o.number)}`;
        if (fromTest !== !!o.pay_test) return Response.redirect(`${back}?pay=failed`, 302);
        // Sandbox accounts settle in another currency, so only the live account's amount is compared.
        const want = o.currency !== "QAR" && o.total_local > 0 ? o.total_local : o.total;
        const amountOk = fromTest || Math.abs(st.amount - want) < 0.01 || Math.abs(st.amount - o.total) < 0.01;
        if (st.paid && amountOk) {
          await markPaid(o, st.paymentId, st.invoiceId);
          return Response.redirect(`${back}?pay=ok`, 302);
        }
        return Response.redirect(`${back}?pay=failed`, 302);
      },
    },
  },
});
