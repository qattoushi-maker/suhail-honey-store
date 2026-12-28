/** Sends an event to Google Analytics and Meta Pixel, when either is installed. Never throws. */
type W = Window & { gtag?: (...a: unknown[]) => void; fbq?: (...a: unknown[]) => void };

export function track(event: "add_to_cart" | "begin_checkout" | "purchase", p: { value: number; id?: string; name?: string; qty?: number; order?: string }) {
  if (typeof window === "undefined") return;
  const w = window as W;
  try {
    const items = p.id ? [{ item_id: p.id, item_name: p.name, quantity: p.qty ?? 1, price: p.value / (p.qty ?? 1) }] : undefined;
    w.gtag?.("event", event, { currency: "QAR", value: p.value, ...(items ? { items } : {}), ...(p.order ? { transaction_id: p.order } : {}) });
    const fb = event === "add_to_cart" ? "AddToCart" : event === "begin_checkout" ? "InitiateCheckout" : "Purchase";
    w.fbq?.("track", fb, { currency: "QAR", value: p.value, ...(p.id ? { content_ids: [p.id], content_type: "product" } : {}) });
  } catch {
    /* ignore */
  }
}

/** Loads Google Analytics 4 and/or Meta Pixel once, using the ids saved in admin Settings. */
export function installAnalytics(ga4: string, pixel: string) {
  if (typeof window === "undefined") return;
  const w = window as W & { dataLayer?: unknown[]; _suhailAnalytics?: boolean; _fbq?: unknown };
  if (w._suhailAnalytics) return;
  w._suhailAnalytics = true;
  if (/^G-[A-Z0-9]{4,20}$/.test(ga4)) {
    const s = document.createElement("script");
    s.async = true;
    s.src = `https://www.googletagmanager.com/gtag/js?id=${ga4}`;
    document.head.appendChild(s);
    w.dataLayer = w.dataLayer || [];
    // eslint-disable-next-line prefer-rest-params
    w.gtag = function () { (w.dataLayer as unknown[]).push(arguments); };
    w.gtag("js", new Date());
    w.gtag("config", ga4, { send_page_view: false });
  }
  if (/^\d{6,20}$/.test(pixel)) {
    const n: ((...a: unknown[]) => void) & { queue?: unknown[]; loaded?: boolean; version?: string; push?: unknown; callMethod?: (...a: unknown[]) => void } = function (...a: unknown[]) {
      if (n.callMethod) n.callMethod(...a);
      else n.queue!.push(a);
    };
    n.queue = [];
    n.loaded = true;
    n.version = "2.0";
    n.push = n;
    w.fbq = n;
    w._fbq = n;
    const s = document.createElement("script");
    s.async = true;
    s.src = "https://connect.facebook.net/en_US/fbevents.js";
    document.head.appendChild(s);
    w.fbq("init", pixel);
  }
}

export function trackPageView(path: string) {
  if (typeof window === "undefined") return;
  const w = window as W;
  try {
    w.gtag?.("event", "page_view", { page_path: path, page_location: window.location.href, page_title: document.title });
    w.fbq?.("track", "PageView");
  } catch {
    /* ignore */
  }
}
