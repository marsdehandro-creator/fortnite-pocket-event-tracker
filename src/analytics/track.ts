import { isStandalone } from "../pwa/platform";
import type { AnalyticsEventName, AnalyticsEvents, VitalRating } from "./events";

/**
 * Anonymous usage tracking. OFF unless a collector URL is configured (VITE_ANALYTICS_URL): until then every call
 * returns immediately — nothing is sent and nothing is stored on the visitor's device.
 *
 * When on: events go to the collector with `navigator.sendBeacon`, tagged with a random device id kept in
 * localStorage (no cookies, no fingerprinting). Browsers asking not to be tracked (Global Privacy Control or
 * Do Not Track) are respected.
 */

const ENDPOINT: string | undefined = import.meta.env.VITE_ANALYTICS_URL || undefined;
const DEVICE_KEY = "fortnite-pocket-event-tracker:device";

function optedOut(): boolean {
  const nav = navigator as Navigator & { globalPrivacyControl?: boolean };
  return nav.globalPrivacyControl === true || navigator.doNotTrack === "1";
}

export const analyticsEnabled = (): boolean => !!ENDPOINT && typeof navigator !== "undefined" && !optedOut();

function deviceId(): string {
  try {
    let id = localStorage.getItem(DEVICE_KEY);
    if (!id) {
      id = crypto.randomUUID();
      localStorage.setItem(DEVICE_KEY, id);
    }
    return id;
  } catch {
    return "ephemeral";
  }
}

export function track<E extends AnalyticsEventName>(event: E, props: AnalyticsEvents[E]): void {
  if (!analyticsEnabled() || !ENDPOINT) return;
  try {
    const body = JSON.stringify({ event, props, device: deviceId(), ts: new Date().toISOString(), v: 1 });
    if (!navigator.sendBeacon?.(ENDPOINT, new Blob([body], { type: "application/json" }))) {
      void fetch(ENDPOINT, { method: "POST", body, keepalive: true, headers: { "Content-Type": "application/json" } }).catch(() => undefined);
    }
  } catch {
    /* analytics must never break the page */
  }
}

/** Fires once: whenever `key` is new this page load. */
const onceKeys = new Set<string>();
export function trackOnce<E extends AnalyticsEventName>(key: string, event: E, props: AnalyticsEvents[E]): void {
  if (onceKeys.has(key)) return;
  onceKeys.add(key);
  track(event, props);
}

function classifySource(): AnalyticsEvents["app_open"]["source"] {
  const params = new URLSearchParams(location.search);
  if (params.get("src") === "alert") return "alert";
  const ref = document.referrer;
  if (!ref || new URL(ref).origin === location.origin) return "direct";
  if (/google\.|bing\.|duckduckgo\.|yahoo\.|ecosia\./i.test(ref)) return "search";
  if (/discord|twitter\.|x\.com|t\.co|reddit|facebook|instagram|tiktok|youtube|whatsapp/i.test(ref)) return "social";
  return "other";
}

function classifyDevice(): AnalyticsEvents["app_open"]["device"] {
  const ua = navigator.userAgent;
  if (/iPad|Tablet/i.test(ua) || (/Android/i.test(ua) && !/Mobile/i.test(ua))) return "tablet";
  if (/Mobi|iPhone|Android/i.test(ua)) return "mobile";
  return "desktop";
}

const LIMITS: Record<"LCP" | "INP" | "CLS", [number, number]> = { LCP: [2500, 4000], INP: [200, 500], CLS: [0.1, 0.25] };
const rate = (metric: keyof typeof LIMITS, v: number): VitalRating => (v <= LIMITS[metric][0] ? "good" : v <= LIMITS[metric][1] ? "needs-improvement" : "poor");

/** Page-level tracking: the visit itself, errors, offline launches and Core Web Vitals. Call once at startup. */
export function initAnalytics(alertsOn: () => boolean, page: AnalyticsEvents["app_open"]["page"] = "home"): void {
  if (!analyticsEnabled()) return;
  track("app_open", { page, mode: isStandalone() ? "installed" : "browser", source: classifySource(), device: classifyDevice(), alerts: alertsOn() ? "on" : "off" });
  if (!navigator.onLine) track("offline_open", {});
  window.addEventListener("error", (e) => trackOnce(`err:${e.message}`, "js_error", { message: String(e.message).slice(0, 80) }));

  // Core Web Vitals, reported once when the page is hidden (the standard moment to finalise them).
  let lcp = 0;
  let cls = 0;
  let inp = 0;
  try {
    new PerformanceObserver((list) => list.getEntries().forEach((e) => (lcp = e.startTime))).observe({ type: "largest-contentful-paint", buffered: true });
    new PerformanceObserver((list) =>
      list.getEntries().forEach((e) => {
        const shift = e as PerformanceEntry & { value: number; hadRecentInput: boolean };
        if (!shift.hadRecentInput) cls += shift.value;
      }),
    ).observe({ type: "layout-shift", buffered: true });
    new PerformanceObserver((list) => list.getEntries().forEach((e) => (inp = Math.max(inp, e.duration)))).observe({
      type: "event",
      buffered: true,
      durationThreshold: 40,
    } as PerformanceObserverInit);
  } catch {
    /* older browsers: no vitals */
  }
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState !== "hidden") return;
    if (lcp) trackOnce("vital:LCP", "vitals", { metric: "LCP", rating: rate("LCP", lcp) });
    trackOnce("vital:CLS", "vitals", { metric: "CLS", rating: rate("CLS", cls) });
    if (inp) trackOnce("vital:INP", "vitals", { metric: "INP", rating: rate("INP", inp) });
  });
}
