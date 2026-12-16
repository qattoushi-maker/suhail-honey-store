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

export type MfConfig = { base: string; key: string; test: boolean; script: string };

const MF_TEST_SCRIPT = "https://demo.myfatoorah.com/sessions/v1/session.js";
const MF_LIVE_SCRIPT: Record<Secrets["mfCountry"], string> = {
  QAT: "https://qa.myfatoorah.com/sessions/v1/session.js",
  SAU: "https://sa.myfatoorah.com/sessions/v1/session.js",
  ARE: "https://ae.myfatoorah.com/sessions/v1/session.js",
  KWT: "https://portal.myfatoorah.com/sessions/v1/session.js",
  BHR: "https://portal.myfatoorah.com/sessions/v1/session.js",
  OMN: "https://portal.myfatoorah.com/sessions/v1/session.js",
};

/** Live config when the owner has saved a key; sandbox only when `allowTest` (signed-in admin testing). */
export async function mfConfig(allowTest: boolean): Promise<MfConfig | null> {
  const s = await getSecrets();
  if (s.mfToken) return { base: MF_LIVE_BASE[s.mfCountry] ?? MF_LIVE_BASE.QAT, key: s.mfToken, test: false, script: MF_LIVE_SCRIPT[s.mfCountry] ?? MF_LIVE_SCRIPT.QAT };
  if (allowTest) return { base: MF_TEST_BASE, key: MF_TEST_KEY, test: true, script: MF_TEST_SCRIPT };
  return null;
}

async function mfPost<T>(cfg: MfConfig, path: string, body: unknown, method: "POST" | "GET" = "POST"): Promise<T> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 20000);
  try {
    const r = await fetch(`${cfg.base}${path}`, {
      method,
      headers: { Authorization: `Bearer ${cfg.key}`, "Content-Type": "application/json", Accept: "application/json" },
      body: method === "POST" ? JSON.stringify(body) : undefined,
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


// ---------- Embedded payment (v3): the card form shows inside our own page ----------
function splitMobile(phone: string, dialIn?: string) {
  const dial = (dialIn || "+974").replace(/\D/g, "");
  let digits = phone.replace(/\D/g, "").replace(/^00/, "");
  let code = dial;
  for (const c of ["974", "966", "971", "965", "973", "968", "962", "20", "961", "963", "970", "964", "967", "249", "212", "216", "213", "90", "91", "92", "880", "977", "94", "63", "44", "1"]) {
    if (phone.trim().startsWith("+") && digits.startsWith(c)) {
      code = c;
      digits = digits.slice(c.length);
      break;
    }
  }
  return { CountryCode: `+${code}`, Number: digits.replace(/^0+/, "").slice(0, 11) };
}

export async function createSession(
  cfg: MfConfig,
  o: { number: string; total: number; currency?: string; name: string; phone: string; email: string; lang: "ar" | "en"; origin: string; dial?: string },
): Promise<{ sessionId: string }> {
  const d = await mfPost<{ SessionId: string }>(cfg, "/v3/sessions", {
    PaymentMode: "COMPLETE_PAYMENT",
    Order: { Amount: o.total, Currency: o.currency || "QAR", ExternalIdentifier: o.number },
    Customer: { Name: o.name.slice(0, 100), Mobile: splitMobile(o.phone, o.dial), Email: o.email || undefined, Reference: o.number },
    IntegrationUrls: { Redirection: `${o.origin}/api/pay/return` },
    Language: o.lang === "ar" ? "AR" : "EN",
    MetaData: { UDF1: o.number },
  });
  return { sessionId: d.SessionId };
}

export type PayCheck = { paid: boolean; amount: number; currency: string; paymentId: string; invoiceId: string; reference: string };

type TxResult = {
  Invoice?: { Id?: string | number; Status?: string; ExternalIdentifier?: string | null };
  Transaction?: { Status?: string; PaymentId?: string };
  Amount?: { ValueInBaseCurrency?: number; BaseCurrency?: string; ValueInDisplayCurrency?: number; DisplayCurrency?: string };
};

export async function sessionResult(cfg: MfConfig, sessionId: string): Promise<PayCheck | null> {
  const d = await mfPost<{ Order?: { Amount?: number; Currency?: string; ExternalIdentifier?: string }; TransactionResult?: TxResult | null }>(
    cfg,
    `/v3/sessions/${encodeURIComponent(sessionId)}`,
    null,
    "GET",
  );
  const t = d.TransactionResult;
  if (!t) return null;
  return {
    paid: t.Invoice?.Status === "PAID" && t.Transaction?.Status === "SUCCESS",
    amount: Number(d.Order?.Amount ?? 0),
    currency: d.Order?.Currency ?? "",
    paymentId: String(t.Transaction?.PaymentId ?? ""),
    invoiceId: String(t.Invoice?.Id ?? ""),
    reference: d.Order?.ExternalIdentifier ?? t.Invoice?.ExternalIdentifier ?? "",
  };
}

export async function paymentResultV3(cfg: MfConfig, paymentId: string): Promise<PayCheck> {
  const d = await mfPost<TxResult>(cfg, `/v3/payments/${encodeURIComponent(paymentId)}`, null, "GET");
  return {
    paid: d.Invoice?.Status === "PAID" && d.Transaction?.Status === "SUCCESS",
    amount: Number(d.Amount?.ValueInDisplayCurrency ?? d.Amount?.ValueInBaseCurrency ?? 0),
    currency: d.Amount?.DisplayCurrency ?? d.Amount?.BaseCurrency ?? "",
    paymentId,
    invoiceId: String(d.Invoice?.Id ?? ""),
    reference: d.Invoice?.ExternalIdentifier ?? "",
  };
}
