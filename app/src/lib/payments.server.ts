import { getSecrets, type Secrets } from "./db.server";

// MyFatoorah: public sandbox key from docs.myfatoorah.com (test cards only, no real money).
const MF_TEST_KEY = "SK_KWT_vVZlnnAqu8jRByOWaRPNId4ShzEDNt256dvnjebuyzo52dXjAfRx2ixW5umjWSUx";
const MF_TEST_BASE = "https://apitest.myfatoorah.com";
const MF_LIVE_BASE: Record<Secrets["mfCountry"], string> = {
  QAT: "https://api-qa.myfatoorah.com",
  SAU: "https://api-sa.myfatoorah.com",
  KWT: "https://api.myfatoorah.com",
  ARE: "https://api.myfatoorah.com",
  BHR: "https://api.myfatoorah.com",
  OMN: "https://api.myfatoorah.com",
};

export type MfConfig = { base: string; key: string; test: boolean };

/** Live config when the owner has saved a key; sandbox only when `allowTest` (signed-in admin testing). */
export async function mfConfig(allowTest: boolean): Promise<MfConfig | null> {
  const s = await getSecrets();
  if (s.mfToken) return { base: MF_LIVE_BASE[s.mfCountry] ?? MF_LIVE_BASE.QAT, key: s.mfToken, test: false };
  if (allowTest) return { base: MF_TEST_BASE, key: MF_TEST_KEY, test: true };
  return null;
}

async function mfPost<T>(cfg: MfConfig, path: string, body: unknown): Promise<T> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 20000);
  try {
    const r = await fetch(`${cfg.base}${path}`, {
      method: "POST",
      headers: { Authorization: `Bearer ${cfg.key}`, "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(body),
      signal: ctrl.signal,
    });
    const j = (await r.json().catch(() => null)) as { IsSuccess?: boolean; Message?: string; Data?: unknown; ValidationErrors?: { Error: string }[] } | null;
    if (!r.ok || !j?.IsSuccess) {
      const why = j?.ValidationErrors?.map((e) => e.Error).join("; ") || j?.Message || `HTTP ${r.status}`;
      throw new Error(`MyFatoorah: ${why}`);
    }
    return j.Data as T;
  } finally {
    clearTimeout(timer);
  }
}

export async function createInvoice(
  cfg: MfConfig,
  o: { number: string; total: number; name: string; phone: string; email: string; lang: "ar" | "en"; origin: string; dial?: string },
): Promise<{ url: string; invoiceId: string }> {
  const dial = (o.dial || "+974").replace(/\D/g, "");
  let digits = o.phone.replace(/\D/g, "").replace(/^00/, "");
  if (digits.startsWith(dial) && digits.length > dial.length + 6) digits = digits.slice(dial.length);
  digits = digits.replace(/^0+/, "");
  const data = await mfPost<{ InvoiceId: number; InvoiceURL: string }>(cfg, "/v2/SendPayment", {
    InvoiceValue: o.total,
    CustomerName: o.name.slice(0, 100),
    NotificationOption: "LNK",
    DisplayCurrencyIso: "QAR",
    CustomerReference: o.number,
    UserDefinedField: o.number,
    Language: o.lang === "ar" ? "AR" : "EN",
    CustomerEmail: o.email || undefined,
    MobileCountryCode: `+${dial}`,
    CustomerMobile: digits.slice(0, 11) || undefined,
    CallBackUrl: `${o.origin}/api/pay/return`,
    ErrorUrl: `${o.origin}/api/pay/return`,
    InvoiceItems: [{ ItemName: `Suhail order ${o.number}`, Quantity: 1, UnitPrice: o.total }],
  });
  return { url: data.InvoiceURL, invoiceId: String(data.InvoiceId) };
}

export type MfStatus = { paid: boolean; status: string; reference: string; invoiceId: string; value: number; paymentId: string };

export async function paymentStatus(cfg: MfConfig, key: string, keyType: "PaymentId" | "InvoiceId"): Promise<MfStatus> {
  const d = await mfPost<{
    InvoiceId: number;
    InvoiceStatus: string;
    CustomerReference: string;
    UserDefinedField: string;
    InvoiceValue: number;
    InvoiceTransactions?: { PaymentId: string; TransactionStatus: string }[];
  }>(cfg, "/v2/GetPaymentStatus", { Key: key, KeyType: keyType });
  const tx = d.InvoiceTransactions?.find((t) => t.TransactionStatus === "Succss" || t.TransactionStatus === "Success") ?? d.InvoiceTransactions?.[0];
  return {
    paid: d.InvoiceStatus === "Paid",
    status: d.InvoiceStatus,
    reference: d.CustomerReference || d.UserDefinedField,
    invoiceId: String(d.InvoiceId),
    value: d.InvoiceValue,
    paymentId: tx?.PaymentId ?? key,
  };
}
