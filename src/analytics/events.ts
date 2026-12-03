/**
 * Usage-analytics event contract — the single source of truth for what the site may send.
 * Kept small and anonymous on purpose: no accounts, no cookies, no free text beyond a trimmed search query,
 * no location (a collector may derive country server-side). See README "Usage analytics".
 */

export type PanelName = "updates" | "events" | "landing" | "secrets" | "season_intel";
export type DataAgeBucket = "lt24h" | "1-3d" | "3-7d" | "gt7d";
export type VitalRating = "good" | "needs-improvement" | "poor";

export interface AnalyticsEvents {
  /** Once per page load. Visits, devices, sources and the installed/alerts segments all come from this. */
  app_open: { page: "home" | "live-events"; mode: "installed" | "browser"; source: "alert" | "direct" | "search" | "social" | "other"; device: "mobile" | "tablet" | "desktop"; alerts: "on" | "off" };
  /** How old the tournament data was when it was shown. */
  data_age: { bucket: DataAgeBucket };
  data_error: { source: "tournaments" };
  js_error: { message: string };
  offline_open: Record<string, never>;
  vitals: { metric: "LCP" | "INP" | "CLS"; rating: VitalRating };

  panel_open: { panel: PanelName };
  filter_change: { filter: "type" | "status" | "format" | "region"; value: string };
  view_all: { panel: PanelName };
  read_more: Record<string, never>;
  outbound: { kind: "rules" | "source" | "epic_status" | "competitive" };
  search: { query: string; results: number };
  landing_sort: { sort: string };

  install_shown: { mode: "prompt" | "ios" };
  install_click: { mode: "prompt" | "ios" };
  install_outcome: { outcome: "accepted" | "dismissed" | "ios_added" };

  alerts_open: Record<string, never>;
  alerts_enable: { result: "granted" | "denied" | "default" | "unsupported" };
  alerts_test: Record<string, never>;
  alerts_filters: { field: "tournaments" | "updates" | "categories" | "regions" | "formats" };
  calendar_export: { scope: "single" | "bulk"; count: number };
}

export type AnalyticsEventName = keyof AnalyticsEvents;

/** Search queries are trimmed and lower-cased so stray gamertags or long text never leave the device intact. */
export const sanitizeQuery = (q: string) => q.trim().toLowerCase().replace(/\s+/g, " ").slice(0, 40);

export function dataAgeBucket(updatedAt: string | undefined, now: number): DataAgeBucket | null {
  const t = updatedAt ? Date.parse(updatedAt) : NaN;
  if (Number.isNaN(t)) return null;
  const h = (now - t) / 3_600_000;
  if (h < 24) return "lt24h";
  if (h < 72) return "1-3d";
  if (h < 168) return "3-7d";
  return "gt7d";
}
