import type { InfoStatus, LiveEvent, Likelihood, Prediction, TimelineStage } from "../types/liveEvents";
import { toDate, type DateInput } from "./time";

/** Everything time-dependent on the Live Events page is derived here (pure, tested). */

export const LIKELIHOOD_META: Record<Likelihood, { emoji: string; label: string }> = {
  high: { emoji: "🟢", label: "Highly likely" },
  possible: { emoji: "🟡", label: "Possible" },
  speculation: { emoji: "🔴", label: "Pure speculation" },
};

export const INFO_STATUS_LABEL: Record<InfoStatus, string> = {
  confirmed: "Confirmed",
  rumored: "Rumoured",
  leaked: "Leaked",
};

/** The 🟢🟡🔴 band for a 0–100 confidence. */
export function likelihoodOf(confidence: number): Likelihood {
  if (confidence >= 70) return "high";
  if (confidence >= 35) return "possible";
  return "speculation";
}

export type EventPhase = "upcoming" | "doors-open" | "live" | "ended";

const DEFAULT_DURATION_MIN = 60;

export function eventEnd(e: LiveEvent): number {
  return e.endsAt ? Date.parse(e.endsAt) : Date.parse(e.startsAt) + (e.expectedDurationMinutes ?? DEFAULT_DURATION_MIN) * 60_000;
}

export function eventPhase(e: LiveEvent, now: DateInput): EventPhase {
  const t = toDate(now).getTime();
  if (t >= eventEnd(e)) return "ended";
  if (t >= Date.parse(e.startsAt)) return "live";
  if (e.doorsOpenAt && t >= Date.parse(e.doorsOpenAt)) return "doors-open";
  return "upcoming";
}

/**
 * The event the hero counts down to: the soonest CONFIRMED event that hasn't ended. If nothing confirmed is
 * coming, the soonest rumoured/leaked one is returned with `confirmed: false` so the page can say so honestly.
 */
export function featuredEvent(events: LiveEvent[], now: DateInput): { event: LiveEvent; confirmed: boolean } | null {
  const open = events.filter((e) => eventPhase(e, now) !== "ended").sort((a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt));
  const confirmed = open.find((e) => e.status === "confirmed");
  if (confirmed) return { event: confirmed, confirmed: true };
  return open[0] ? { event: open[0], confirmed: false } : null;
}

/** Other events still to come (excluding the featured one), soonest first. */
export function laterEvents(events: LiveEvent[], featuredId: string | undefined, now: DateInput): LiveEvent[] {
  return events
    .filter((e) => e.id !== featuredId && eventPhase(e, now) !== "ended")
    .sort((a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt));
}

/** Index of the stage the current cycle is in: the last stage whose start has passed (-1 before the first). */
export function currentStageIndex(stages: TimelineStage[], now: DateInput): number {
  const t = toDate(now).getTime();
  let idx = -1;
  stages.forEach((s, i) => {
    if (s.startsAt && Date.parse(s.startsAt) <= t) idx = i;
  });
  return idx;
}

export type StageState = "done" | "current" | "next";

export function stageState(index: number, current: number): StageState {
  if (index < current) return "done";
  if (index === current) return "current";
  return "next";
}

export function sortPredictions(list: Prediction[]): Prediction[] {
  return [...list].sort((a, b) => b.confidence - a.confidence || a.title.localeCompare(b.title));
}
