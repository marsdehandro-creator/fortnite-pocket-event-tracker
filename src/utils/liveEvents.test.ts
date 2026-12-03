import { describe, expect, it } from "vitest";
import liveEventsFile from "../../public/data/live-events.json";
import type { LiveEvent, TimelineStage } from "../types/liveEvents";
import { currentStageIndex, eventPhase, featuredEvent, laterEvents, likelihoodOf, sortPredictions, stageState } from "./liveEvents";
import { isArchiveEvent, isChapterSignal, isChecklistItem, isLiveEvent, isPrediction, isTimelineStage, parseLiveEvents } from "./validateLiveEvents";

const ev = (over: Partial<LiveEvent>): LiveEvent => ({
  id: "finale",
  name: "Finale",
  kind: "chapter-finale",
  status: "confirmed",
  doorsOpenAt: "2026-12-05T20:20:00+02:00",
  startsAt: "2026-12-05T21:00:00+02:00",
  summary: "x",
  rewards: [],
  prep: [],
  sources: [],
  ...over,
});

describe("event phase", () => {
  const e = ev({});
  it.each([
    ["2026-12-05T20:00:00+02:00", "upcoming"],
    ["2026-12-05T20:30:00+02:00", "doors-open"],
    ["2026-12-05T21:10:00+02:00", "live"],
    ["2026-12-05T22:01:00+02:00", "ended"], // default 60 min when the length isn't announced
  ])("at %s → %s", (now, phase) => {
    expect(eventPhase(e, now)).toBe(phase);
  });

  it("uses a known end time or expected duration", () => {
    expect(eventPhase(ev({ expectedDurationMinutes: 30 }), "2026-12-05T21:40:00+02:00")).toBe("ended");
    expect(eventPhase(ev({ endsAt: "2026-12-05T23:00:00+02:00" }), "2026-12-05T22:30:00+02:00")).toBe("live");
  });
});

describe("featured event (the countdown)", () => {
  const confirmed = ev({ id: "a", startsAt: "2026-12-05T21:00:00+02:00" });
  const leaked = ev({ id: "b", status: "leaked", startsAt: "2026-12-01T21:00:00+02:00", doorsOpenAt: undefined });
  const later = ev({ id: "c", startsAt: "2026-12-20T21:00:00+02:00", doorsOpenAt: undefined });

  it("prefers the soonest CONFIRMED event, even if a leaked one is sooner", () => {
    expect(featuredEvent([leaked, later, confirmed], "2026-11-30T12:00:00+02:00")).toEqual({ event: confirmed, confirmed: true });
  });

  it("falls back to an unconfirmed event, flagged as such, when nothing confirmed is left", () => {
    const r = featuredEvent([confirmed, ev({ id: "w", status: "leaked", startsAt: "2026-12-17T00:00:00+02:00", doorsOpenAt: undefined })], "2026-12-06T12:00:00+02:00");
    expect(r?.confirmed).toBe(false);
    expect(r?.event.id).toBe("w");
    expect(featuredEvent([confirmed], "2026-12-06T12:00:00+02:00")).toBeNull();
  });

  it("lists the rest soonest first, without ended ones", () => {
    expect(laterEvents([later, confirmed, leaked], "a", "2026-12-03T12:00:00+02:00").map((e) => e.id)).toEqual(["c"]);
  });
});

describe("timeline stage", () => {
  const stage = (id: string, order: number, startsAt?: string): TimelineStage => ({
    id,
    kind: "teasers",
    order,
    title: id,
    startsAt,
    usually: "x",
    watchFor: [],
    announcements: [],
    examples: [],
  });
  const stages = [stage("a", 1, "2026-11-01T00:00:00+02:00"), stage("b", 2, "2026-11-24T00:00:00+02:00"), stage("c", 3, "2026-12-05T20:20:00+02:00"), stage("d", 4)];

  it("is the last stage whose start has passed", () => {
    expect(currentStageIndex(stages, "2026-10-01T00:00:00+02:00")).toBe(-1);
    expect(currentStageIndex(stages, "2026-12-03T12:00:00+02:00")).toBe(1);
    expect(currentStageIndex(stages, "2026-12-05T21:00:00+02:00")).toBe(2);
  });

  it("labels stages done / current / next", () => {
    expect([0, 1, 2].map((i) => stageState(i, 1))).toEqual(["done", "current", "next"]);
  });
});

describe("confidence bands", () => {
  it("maps percentages to 🟢 🟡 🔴", () => {
    expect([90, 70, 69, 35, 34, 0].map(likelihoodOf)).toEqual(["high", "high", "possible", "possible", "speculation", "speculation"]);
  });
  it("sorts predictions most confident first", () => {
    const p = (id: string, confidence: number) => ({ id, confidence, title: id, category: "map" as const, evidence: ["e"], reasoning: "r", impact: "i", basis: "leaked" as const });
    expect(sortPredictions([p("a", 20), p("b", 90), p("c", 50)]).map((x) => x.id)).toEqual(["b", "c", "a"]);
  });
});

describe("public/data/live-events.json", () => {
  const raw = liveEventsFile as unknown as Record<string, unknown[]>;

  it("parses, and every record is valid (none silently dropped)", () => {
    const parsed = parseLiveEvents(liveEventsFile);
    expect(parsed).not.toBeNull();
    const bad = [
      ...raw.events.filter((x) => !isLiveEvent(x)),
      ...raw.timeline.filter((x) => !isTimelineStage(x)),
      ...raw.signals.filter((x) => !isChapterSignal(x)),
      ...raw.predictions.filter((x) => !isPrediction(x)),
      ...raw.checklist.filter((x) => !isChecklistItem(x)),
      ...raw.archive.filter((x) => !isArchiveEvent(x)),
    ];
    expect(bad).toEqual([]);
  });

  it("has unique ids within each list", () => {
    for (const key of ["events", "timeline", "signals", "predictions", "checklist", "archive"]) {
      const ids = (raw[key] as { id: string }[]).map((x) => x.id);
      expect(new Set(ids).size, key).toBe(ids.length);
    }
  });

  it("covers all six timeline stages in order", () => {
    const kinds = parseLiveEvents(liveEventsFile)!.timeline.map((s) => s.kind);
    expect(kinds).toEqual(["current-season", "build-up", "teasers", "live-event", "downtime", "new-season"]);
  });

  it("never presents a rumour or leak with a confirmed-looking countdown", () => {
    const parsed = parseLiveEvents(liveEventsFile)!;
    for (const e of parsed.events) if (e.status !== "confirmed") expect(e.sources.length, e.id).toBeGreaterThan(0);
  });
});
