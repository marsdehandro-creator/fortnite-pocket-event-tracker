/**
 * Live Events & Chapter Timeline — data contract.
 *
 * One JSON document (public/data/live-events.json) drives the whole page, fetched at runtime so new events,
 * predictions and archive entries never need a code change. Every timestamp is ISO-8601 with an explicit offset
 * (written in SAST, +02:00). Statuses that depend on the clock (upcoming / live / ended, current timeline stage)
 * are DERIVED, never stored.
 *
 * Trust labels keep facts and guesses apart:
 *  - InfoStatus — where a piece of information comes from: Epic confirmed it, it's rumoured, or it leaked.
 *  - Likelihood — the page's rating of how likely something is: 🟢 high · 🟡 possible · 🔴 speculation.
 */

export type IsoDateString = string;

export type InfoStatus = "confirmed" | "rumored" | "leaked";
export type Likelihood = "high" | "possible" | "speculation";

export interface SourceRef {
  label: string;
  url: string;
}

export type LiveEventKind = "chapter-finale" | "season-finale" | "live-event" | "concert" | "seasonal-event";

export interface EventReward {
  name: string;
  /** How to earn it, in plain words. */
  how: string;
  /** Optional earning window. */
  from?: IsoDateString;
  to?: IsoDateString;
  status: InfoStatus;
}

export interface LiveEvent {
  id: string;
  name: string;
  kind: LiveEventKind;
  status: InfoStatus;
  startsAt: IsoDateString;
  /** When the event playlist/lobby opens, if announced. */
  doorsOpenAt?: IsoDateString;
  /** Known end, or leave empty — the page then assumes `expectedDurationMinutes` (default 60) for its "live" state. */
  endsAt?: IsoDateString;
  expectedDurationMinutes?: number;
  /** True when the date is known but the time isn't. */
  timeTbd?: boolean;
  summary: string;
  /** What it closes and what comes next, e.g. "Chapter 7" → "Fortnite Infinite Season 1". */
  closes?: string;
  opens?: string;
  rewards: EventReward[];
  /** Recommended preparation steps, in order. */
  prep: string[];
  /** One-time only? null = not announced. */
  replay?: boolean | null;
  sources: SourceRef[];
}

export type TimelineStageKind = "current-season" | "build-up" | "teasers" | "live-event" | "downtime" | "new-season";

export interface TimelineStage {
  id: string;
  kind: TimelineStageKind;
  order: number;
  title: string;
  /** When this stage starts in the CURRENT cycle. Omit while unknown. */
  startsAt?: IsoDateString;
  /** The start time is an estimate (shown as "Expected"). */
  estimated?: boolean;
  /** What is happening in this stage right now / this cycle. */
  thisCycle?: string;
  usually: string;
  watchFor: string[];
  announcements: string[];
  examples: { label: string; text: string }[];
}

export type SignalCategory = "epic-indicator" | "map" | "story" | "event-pattern" | "community";

export interface ChapterSignal {
  id: string;
  category: SignalCategory;
  title: string;
  description: string;
  likelihood: Likelihood;
  /** Has this sign shown up in the current cycle? */
  seenThisCycle: boolean;
  evidence?: string;
  sourceUrl?: string;
}

export type PredictionCategory = "storyline" | "map" | "teaser" | "theory" | "collab" | "mechanics" | "theme" | "schedule";

export interface Prediction {
  id: string;
  category: PredictionCategory;
  title: string;
  /** 0–100. The 🟢🟡🔴 band is derived from it (>= 70 high, >= 35 possible, else speculation). */
  confidence: number;
  evidence: string[];
  reasoning: string;
  impact: string;
  /** Where the underlying information comes from. */
  basis: InfoStatus;
  sources?: SourceRef[];
}

export interface ChecklistItem {
  id: string;
  label: string;
  detail?: string;
}

export interface ArchiveEvent {
  id: string;
  name: string;
  kind: LiveEventKind;
  date: IsoDateString;
  /** What it ended, e.g. "Chapter 1 · Season X". */
  ended: string;
  /** What followed, e.g. "Chapter 2 · Season 1 (15 Oct 2019)". */
  ledTo: string;
  summary: string;
  impact: string;
  sourceUrl?: string;
}

export interface LiveEventsData {
  updatedAt: IsoDateString;
  /** Short label for the current era, e.g. "Chapter 7 · Treasure Hunters". */
  currentEra: string;
  events: LiveEvent[];
  timeline: TimelineStage[];
  signals: ChapterSignal[];
  predictions: Prediction[];
  checklist: ChecklistItem[];
  archive: ArchiveEvent[];
}
