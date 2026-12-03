import type {
  ArchiveEvent,
  ChapterSignal,
  ChecklistItem,
  EventReward,
  LiveEvent,
  LiveEventsData,
  Prediction,
  SourceRef,
  TimelineStage,
} from "../types/liveEvents";
import { isIsoWithOffset, isOneOf, isOptIso, isOptString, isRecord, isString, isTypeSlug } from "./validate";

/** Runtime validators for public/data/live-events.json. A bad record is dropped, never shown half-broken. */

const INFO = ["confirmed", "rumored", "leaked"] as const;
const LIKELIHOOD = ["high", "possible", "speculation"] as const;
const EVENT_KINDS = ["chapter-finale", "season-finale", "live-event", "concert", "seasonal-event"] as const;
const STAGE_KINDS = ["current-season", "build-up", "teasers", "live-event", "downtime", "new-season"] as const;
const SIGNAL_CATS = ["epic-indicator", "map", "story", "event-pattern", "community"] as const;
const PREDICTION_CATS = ["storyline", "map", "teaser", "theory", "collab", "mechanics", "theme", "schedule"] as const;

const isStrings = (v: unknown): v is string[] => Array.isArray(v) && v.every(isString);
const isUrl = (v: unknown): v is string => isString(v) && /^https?:\/\//.test(v);

export const isSourceRef = (v: unknown): v is SourceRef => isRecord(v) && isString(v.label) && isUrl(v.url);

function isReward(v: unknown): v is EventReward {
  return isRecord(v) && isString(v.name) && isString(v.how) && isOptIso(v.from) && isOptIso(v.to) && isOneOf(INFO, v.status);
}

export function isLiveEvent(v: unknown): v is LiveEvent {
  return (
    isRecord(v) &&
    isTypeSlug(v.id) &&
    isString(v.name) &&
    isOneOf(EVENT_KINDS, v.kind) &&
    isOneOf(INFO, v.status) &&
    isIsoWithOffset(v.startsAt) &&
    isOptIso(v.doorsOpenAt) &&
    isOptIso(v.endsAt) &&
    (v.endsAt === undefined || Date.parse(v.endsAt as string) > Date.parse(v.startsAt as string)) &&
    (v.expectedDurationMinutes === undefined || (typeof v.expectedDurationMinutes === "number" && v.expectedDurationMinutes > 0)) &&
    (v.timeTbd === undefined || typeof v.timeTbd === "boolean") &&
    isString(v.summary) &&
    isOptString(v.closes) &&
    isOptString(v.opens) &&
    Array.isArray(v.rewards) &&
    v.rewards.every(isReward) &&
    isStrings(v.prep) &&
    (v.replay === undefined || v.replay === null || typeof v.replay === "boolean") &&
    Array.isArray(v.sources) &&
    v.sources.every(isSourceRef)
  );
}

export function isTimelineStage(v: unknown): v is TimelineStage {
  return (
    isRecord(v) &&
    isTypeSlug(v.id) &&
    isOneOf(STAGE_KINDS, v.kind) &&
    typeof v.order === "number" &&
    isString(v.title) &&
    isOptIso(v.startsAt) &&
    (v.estimated === undefined || typeof v.estimated === "boolean") &&
    isOptString(v.thisCycle) &&
    isString(v.usually) &&
    isStrings(v.watchFor) &&
    isStrings(v.announcements) &&
    Array.isArray(v.examples) &&
    v.examples.every((x) => isRecord(x) && isString(x.label) && isString(x.text))
  );
}

export function isChapterSignal(v: unknown): v is ChapterSignal {
  return (
    isRecord(v) &&
    isTypeSlug(v.id) &&
    isOneOf(SIGNAL_CATS, v.category) &&
    isString(v.title) &&
    isString(v.description) &&
    isOneOf(LIKELIHOOD, v.likelihood) &&
    typeof v.seenThisCycle === "boolean" &&
    isOptString(v.evidence) &&
    (v.sourceUrl === undefined || isUrl(v.sourceUrl))
  );
}

export function isPrediction(v: unknown): v is Prediction {
  return (
    isRecord(v) &&
    isTypeSlug(v.id) &&
    isOneOf(PREDICTION_CATS, v.category) &&
    isString(v.title) &&
    typeof v.confidence === "number" &&
    v.confidence >= 0 &&
    v.confidence <= 100 &&
    isStrings(v.evidence) &&
    v.evidence.length > 0 &&
    isString(v.reasoning) &&
    isString(v.impact) &&
    isOneOf(INFO, v.basis) &&
    (v.sources === undefined || (Array.isArray(v.sources) && v.sources.every(isSourceRef)))
  );
}

export const isChecklistItem = (v: unknown): v is ChecklistItem => isRecord(v) && isTypeSlug(v.id) && isString(v.label) && isOptString(v.detail);

export function isArchiveEvent(v: unknown): v is ArchiveEvent {
  return (
    isRecord(v) &&
    isTypeSlug(v.id) &&
    isString(v.name) &&
    isOneOf(EVENT_KINDS, v.kind) &&
    isIsoWithOffset(v.date) &&
    isString(v.ended) &&
    isString(v.ledTo) &&
    isString(v.summary) &&
    isString(v.impact) &&
    (v.sourceUrl === undefined || isUrl(v.sourceUrl))
  );
}

/** Keeps every valid record (dropping and logging bad ones) and rejects the document only if its shape is wrong. */
export function parseLiveEvents(raw: unknown): LiveEventsData | null {
  if (!isRecord(raw) || !isIsoWithOffset(raw.updatedAt) || !isString(raw.currentEra)) return null;
  const keep = <T,>(list: unknown, guard: (v: unknown) => v is T, label: string): T[] => {
    if (!Array.isArray(list)) return [];
    return list.filter((item, i) => {
      const ok = guard(item);
      if (!ok && typeof console !== "undefined") console.warn(`[live-events] dropped invalid ${label} at index ${i}`, item);
      return ok;
    });
  };
  return {
    updatedAt: raw.updatedAt,
    currentEra: raw.currentEra,
    events: keep(raw.events, isLiveEvent, "event"),
    timeline: keep(raw.timeline, isTimelineStage, "timeline stage").sort((a, b) => a.order - b.order),
    signals: keep(raw.signals, isChapterSignal, "signal"),
    predictions: keep(raw.predictions, isPrediction, "prediction"),
    checklist: keep(raw.checklist, isChecklistItem, "checklist item"),
    archive: keep(raw.archive, isArchiveEvent, "archive event"),
  };
}
