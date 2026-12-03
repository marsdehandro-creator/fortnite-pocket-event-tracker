# Live Events & Chapter Timeline

A dedicated page at `live-events/` that helps players get ready for live events, season transitions and chapter changes. It keeps **confirmed facts, rumours and leaks visibly separate**.

- **Page:** `live-events/index.html` → `src/live/main.tsx` → `LiveEventsPage`
- **Data:** `public/data/live-events.json`, fetched at runtime and validated record by record
- **Types:** `src/types/liveEvents.ts` · validators: `src/utils/validateLiveEvents.ts` · derived logic: `src/utils/liveEvents.ts`
- **Tests:** `src/utils/liveEvents.test.ts` checks the logic and that every record in the JSON is valid

---

## 1. UX goal and principles

Players should leave **informed, excited and prepared**, and never mistake a rumour for a fact.

1. **Trust is always visible.** Every event and reward carries a source label: ✓ Confirmed (Epic announced it), ? Rumoured (reported), or ◐ Leaked (dataminers). Every prediction shows a 🟢 / 🟡 / 🔴 likelihood with its confidence %, plus whether it rests on confirmed info, rumours or leaks. Sources are linked.
2. **Countdowns are reserved for confirmed events.** If nothing confirmed is coming, the hero says so and shows the next rumoured or leaked date without a countdown.
3. **Time-dependent state is derived, never stored.** Phases like upcoming, doors open, live and ended, and the current timeline stage, are computed from timestamps, so the page stays right between data updates.
4. **Everything is in SAST,** like the rest of the tracker.
5. **Progressive disclosure.** Short cards first; detail appears on tap (timeline stages) or inside the card (evidence, reasoning, impact).
6. **Same visual system as the dashboard:** dark surfaces, purple → blue → cyan, Chakra Petch headings, soft glow on cards. No Epic logos or art.

---

## 2. Page layout

Section order on every screen size:

| # | Section | Purpose |
|---|---|---|
| 1 | **Hero** | The title, a one-line promise, the current era chip, and an animated countdown to the next *confirmed* event |
| — | **Jump bar** (sticky) | Next event · Timeline · Chapter signs · What's next · Prep checklist · Archive |
| 2 | **Next live event** | Event card (status, time, what it ends and begins, rewards with windows, prep steps, sources) plus an "Also on the radar" side card and the trust-label key |
| 3 | **Event timeline** | Six stages, Current season → Build-up → Teasers → Live event → Downtime → New season, each with what usually happens, what to watch for, expected announcements, examples from past seasons, and "this cycle" notes |
| 4 | **Chapter change tracker** | Signs grouped as Epic indicators, event patterns, map, story and community, with a 🟢🟡🔴 rating, "seen this cycle" flags, a progress meter and a likelihood filter |
| 5 | **What to expect next** | Prediction cards with a confidence meter, evidence, reasoning, gameplay impact and basis; filterable by likelihood |
| 6 | **Prep checklist** | Tickable list, saved per event on the device, with a progress bar and reset |
| 7 | **Historical archive** | Chapter and season finale cards, newest first: date, what ended, what followed, summary, impact, source |

### Desktop wireframe (≥ 960px)

```
┌──────────────────────────────────────────────────────────────────────────────┐
│ ◷ Pocket Event Tracker   Updates Events Landing Secrets [Live Events] More ▾  │
├──────────────────────────────────────────────────────────────────────────────┤
│ LIVE EVENTS · CHAPTER TIMELINE           ┌─────────────────────────────────┐ │
│ Fortnite Live Events                     │ NEXT CONFIRMED LIVE EVENT       │ │
│ & What's Next                            │ Out of Time  [✓ Confirmed]      │ │
│ Get ready for the next live event…       │ ┌──┐ ┌──┐ ┌──┐ ┌──┐             │ │
│ (● Now: Chapter 7 · Treasure Hunters)    │ │01│ │21│ │06│ │31│  ← ticking   │ │
│                                          │ └──┘ └──┘ └──┘ └──┘             │ │
│                                          │ Doors 20:20 · Show Sat 21:00    │ │
│                                          └─────────────────────────────────┘ │
│ ( Next event · Timeline · Chapter signs · What's next · Prep · Archive )  ← sticky │
├──────────────────────────────────────────────────────────────────────────────┤
│ NEXT LIVE EVENT                                                              │
│ ┌──────────────────────────────────────────────┐ ┌─────────────────────────┐ │
│ │ [✓ Confirmed] [Chapter finale] [One-time]    │ │ Also on the radar       │ │
│ │ Out of Time                                  │ │ Winterfest [◐ Leaked]   │ │
│ │ Sat 5 Dec · 21:00 SAST · doors 20:20         │ │ Thu 17 Dec · time TBD   │ │
│ │ Ends Chapter 7 → Begins Infinite S1          │ │ ─────────────────────── │ │
│ │ REWARDS  [card][card]                        │ │ How to read the labels  │ │
│ │          [card][card]                        │ │ ✓ ? ◐                   │ │
│ │ HOW TO PREPARE ① ② ③ ④ ⑤ ⑥                  │ └─────────────────────────┘ │
│ └──────────────────────────────────────────────┘                             │
├──────────────────────────────────────────────────────────────────────────────┤
│ EVENT TIMELINE                                                               │
│   ✓──────────✓──────────◉──────────★──────────⏸──────────➜                   │
│ Current   Build-up   Teasers(Now)  Live event  Downtime   New season         │
│ ┌──────────────────────────────────────────────────────────────────────────┐ │
│ │ This cycle: …                                                           │ │
│ │ What usually happens │ What to watch for     │ From past seasons        │ │
│ └──────────────────────────────────────────────────────────────────────────┘ │
├──────────────────────────────────────────────────────────────────────────────┤
│ SIGNS A CHAPTER IS ENDING   [12 of 13 seen ▓▓▓▓▓▓▓▓▓░]   🟢 🟡 🔴 legend        │
│ (All 13)(🟢 7)(🟡 4)(🔴 2)                                                     │
│ Epic's indicators   [card][card][card]                                       │
│ Live event patterns [card][card][card]   … map, story, community             │
├──────────────────────────────────────────────────────────────────────────────┤
│ WHAT TO EXPECT NEXT   (All)(🟢)(🟡)(🔴)                                          │
│ [90% ▓▓▓▓▓▓▓▓▓░ card] [75% card] [70% card]                                  │
│ [65% card]            [60% card] [45% card] …                                │
├──────────────────────────────────────────────────────────────────────────────┤
│ PREP CHECKLIST  2 of 9 done ▓▓░░░░░░░   [□ item][□ item] (2 columns)           │
├──────────────────────────────────────────────────────────────────────────────┤
│ ARCHIVE  [Zero Hour '25][Remix '24][Big Bang '23]                            │
│          [Fracture '22][Collision '22][The End '21] [The End '19]            │
└──────────────────────────────────────────────────────────────────────────────┘
```

### Mobile wireframe (375px)

```
┌──────────────────────────┐
│ ◷ Pocket      🔍  🔔  ☰  │
├──────────────────────────┤
│ LIVE EVENTS · TIMELINE   │
│ Fortnite Live Events     │
│ & What's Next            │
│ Get ready for…           │
│ (● Now: Chapter 7 · TH)  │
│ ┌──────────────────────┐ │
│ │ NEXT CONFIRMED EVENT │ │
│ │ Out of Time [✓]      │ │
│ │ [01][21][06][31]     │ │
│ │ Doors 20:20 · 21:00  │ │
│ └──────────────────────┘ │
│ (Next·Timeline·Signs·→)  │ ← sticky, swipeable
│ NEXT LIVE EVENT          │
│ ┌ event card ──────────┐ │
│ │ rewards (stacked)    │ │
│ │ ① ② ③ prep steps    │ │
│ └──────────────────────┘ │
│ ┌ Also on the radar ───┐ │
│ EVENT TIMELINE           │
│ ✓ Current season         │
│ │                        │
│ ✓ Build-up               │
│ │                        │
│ ◉ Teasers · Now     ▼    │ ← accordion
│ ┌ detail ──────────────┐ │
│ │ This cycle · Watch…  │ │
│ └──────────────────────┘ │
│ ★ Live event             │
│ ⏸ Downtime               │
│ ➜ New season             │
│ SIGNS (1 column)         │
│ PREDICTIONS (1 column)   │
│ CHECKLIST (1 column)     │
│ ARCHIVE (1 column)       │
└──────────────────────────┘
```

Breakpoints: one column under 700px; two columns for cards from 700px; at 900px the timeline turns from an accordion into a horizontal stepper; the hero and event card split into two columns from 960px; three-column card grids from 1100–1180px. There is no horizontal page scroll at 375px; only the jump bar and filter chips scroll sideways.

---

## 3. Component hierarchy

```
LiveEventsPage                       src/live/LiveEventsPage.tsx
├─ BackgroundArt                     (shared)
├─ TopBar page="live-events"         (shared; section links point back home, "Live Events" is current)
├─ main.live-page
│  ├─ section.live-hero
│  │  ├─ title · subtitle · era chip
│  │  └─ HeroCountdown               upcoming → doors-open → live → (next confirmed | "nothing confirmed")
│  │     └─ Digits ×4                remount-on-change tick animation
│  ├─ nav.jump-bar                   sticky in-page links
│  ├─ SectionHead + UpcomingEventCard
│  │  ├─ StatusBadge, phase chip
│  │  ├─ reward list (window, status)
│  │  ├─ prep steps
│  │  └─ aside: later events + trust-label key
│  ├─ SectionHead + SeasonTimeline   tabs (wide) / accordion (narrow)
│  │  └─ StageDetail                 this cycle · usually · watch for · announcements · examples
│  ├─ SectionHead + ChapterTracker   summary meter + legend, LikelihoodFilterRow, grouped signal cards
│  ├─ SectionHead + Predictions      LikelihoodFilterRow, prediction cards (confidence meter, LikelihoodBadge)
│  ├─ SectionHead + PrepChecklist    per-event saved ticks, progress, reset
│  └─ SectionHead + EventArchive     archive cards, newest first
├─ Footer                            (shared)
└─ AlertsDialog · InstallDialog · SearchDialog (shared; search results open on the home page)
```

Shared helpers: `StatusBadge` (✓ ? ◐), `LikelihoodBadge` (🟢🟡🔴), `SectionHead`, `useLiveEvents()` (fetch + validate + refresh on focus), and `utils/liveEvents.ts` (`featuredEvent`, `eventPhase`, `currentStageIndex`, `likelihoodOf`).

---

## 4. UI/UX recommendations

- **Countdown states:** "Next confirmed live event" → "Doors are open — join now" (cyan) → "Happening now" (red pulse) → the next confirmed event, or an honest "Nothing confirmed yet". After an event, the page switches automatically, with no data edit needed.
- **One-time events:** show a "One-time only" chip and tell players to record it.
- **Rewards:** always include *how* to earn each reward and its window in SAST. The "be in before 21:00" rule is the most common way players miss rewards.
- **Timeline:** highlight the current stage with a glow and pre-open it, so the first thing a player reads is "where are we now". Estimated dates are labelled "Expected".
- **Tracker meter:** "12 of 13 signs seen this cycle" turns many small clues into one clear "how close are we" signal.
- **Predictions:** sort by confidence. Make speculation visibly red and labelled "Pure speculation" so fun theories are clearly marked as such.
- **Checklist:** save ticks per event on the device, so a new event starts with a fresh list.
- **Accessibility:** the timeline is tabs on wide screens and an accordion on narrow ones. Every badge pairs an icon with text, never colour alone. Real checkboxes are kept for screen readers. Motion is switched off under `prefers-reduced-motion`.
- **Performance:** one small JSON file (~25 KB). The page reuses the dashboard's styles, and the service worker caches it, so it opens offline in the installed app.
- **Content governance:** every record has a source. When Epic confirms a rumour, change `status` to `confirmed` and add the official source. Never delete archive entries.
- **After the event:** move the finale into `archive`, roll the `timeline` stages to the next cycle, update `currentEra`, and refresh `signals.seenThisCycle` and `predictions`.

---

## 5. Data architecture

One document drives the page. Add or change content by editing `public/data/live-events.json`; no code changes. Timestamps are ISO-8601 with an explicit offset, written in SAST. Invalid records are dropped (and logged); the tests make sure none are.

```ts
LiveEventsData {
  updatedAt, currentEra,
  events: LiveEvent[], timeline: TimelineStage[], signals: ChapterSignal[],
  predictions: Prediction[], checklist: ChecklistItem[], archive: ArchiveEvent[]
}
```

### Event

```json
{
  "id": "out-of-time",
  "name": "Out of Time",
  "kind": "chapter-finale",
  "status": "confirmed",
  "doorsOpenAt": "2026-12-05T20:20:00+02:00",
  "startsAt": "2026-12-05T21:00:00+02:00",
  "summary": "The Chapter 7 finale: a one-time, in-game story event…",
  "closes": "Chapter 7",
  "opens": "Fortnite Infinite · Season 1",
  "replay": false,
  "rewards": [
    {
      "name": "Golden Community 'Brella, Gold Streak Wrap and Hope's Rucksack back bling",
      "how": "Log in to Fortnite during Golden Community Day.",
      "from": "2026-12-05T16:00:00+02:00",
      "to": "2026-12-05T22:00:00+02:00",
      "status": "confirmed"
    }
  ],
  "prep": ["Join the Out of Time playlist when doors open at 20:20 SAST."],
  "sources": [{ "label": "Epic: Out of Time news post", "url": "https://www.fortnite.com/news/…" }]
}
```

`kind`: chapter-finale | season-finale | live-event | concert | seasonal-event · `status`: confirmed | rumored | leaked · optional `endsAt` / `expectedDurationMinutes` (default 60) for the "live" window · `timeTbd: true` when only the date is known.

### Prediction

```json
{
  "id": "launch-by-sunday",
  "category": "schedule",
  "title": "Infinite Season 1 is playable by Sunday 6 December (SAST)",
  "confidence": 70,
  "evidence": ["Epic's battle pass post lists 5 December", "Zero Hour (2025) relaunched the same day"],
  "reasoning": "Recent chapter changes all relaunched within about a day…",
  "impact": "Expect several hours offline on Saturday night (SAST).",
  "basis": "rumored",
  "sources": [{ "label": "GGRecon", "url": "https://www.ggrecon.com/articles/…" }]
}
```

`confidence` 0–100 maps to 🟢 ≥ 70 · 🟡 ≥ 35 · 🔴 below 35 (`likelihoodOf`). `category`: storyline | map | teaser | theory | collab | mechanics | theme | schedule.

### Timeline entry

```json
{
  "id": "teasers",
  "kind": "teasers",
  "order": 3,
  "title": "Storyline teasers",
  "startsAt": "2026-11-30T16:29:00+02:00",
  "thisCycle": "On 30 Nov Epic teased 'Infinite'…",
  "usually": "Cryptic posts, teaser sites, codes and key art hint at the next era…",
  "watchFor": ["Teaser images and countdown sites", "Key art of a new map"],
  "announcements": ["Next season's name", "First look at the map"],
  "examples": [{ "label": "Fortnite Infinite (2026)", "text": "A code on the teaser site unlocked a loading screen…" }]
}
```

The current stage is the last one whose `startsAt` has passed. `estimated: true` shows "Expected".

### Chapter signal

```json
{
  "id": "teaser-site",
  "category": "epic-indicator",
  "title": "Teaser site, countdown or codes",
  "description": "A dedicated teaser page, a countdown or an in-game code hints at what's next.",
  "likelihood": "high",
  "seenThisCycle": true,
  "evidence": "portals.fortnite.com shows an 'Incoming Anomaly' countdown…",
  "sourceUrl": "https://timesaver.gg/blog/fortnite-infinite"
}
```

### Historical event

```json
{
  "id": "the-end-2019",
  "name": "The End (Chapter 1)",
  "kind": "chapter-finale",
  "date": "2019-10-13T20:00:00+02:00",
  "ended": "Chapter 1 · Season X",
  "ledTo": "Chapter 2 · Season 1, on a new island with swimming, fishing and boats (15 Oct 2019).",
  "summary": "A rocket launch and a meteor shower ended with a black hole swallowing the original island…",
  "impact": "The first chapter change, and proof that a live event could reset the whole game.",
  "sourceUrl": "https://www.gamespot.com/gallery/all-fortnite-live-events-so-far/2900-4115/"
}
```

---

## 6. Suggested API schema

The static JSON file can be swapped for an API without UI changes: `useLiveEvents()` only needs a `LiveEventsData` document. A REST shape that maps 1:1:

| Method & path | Returns | Notes |
|---|---|---|
| `GET /v1/live-events` | `LiveEventsData` | The whole page in one call (what the UI uses) |
| `GET /v1/live-events/events?status=confirmed&from=…&to=…` | `{ updatedAt, items: LiveEvent[] }` | Filter by status and time window |
| `GET /v1/live-events/events/next?confirmed=true` | `{ event: LiveEvent \| null, confirmed: boolean }` | Server-side `featuredEvent` |
| `GET /v1/live-events/timeline` | `{ updatedAt, items: TimelineStage[], currentStageId }` | `currentStageId` is computed at request time |
| `GET /v1/live-events/signals?likelihood=high` | `{ updatedAt, items: ChapterSignal[], seen: number, total: number }` | |
| `GET /v1/live-events/predictions?minConfidence=35` | `{ updatedAt, items: Prediction[] }` | Sorted by confidence, highest first |
| `GET /v1/live-events/archive?kind=chapter-finale` | `{ updatedAt, items: ArchiveEvent[] }` | Newest first |
| `POST/PATCH/DELETE /v1/admin/live-events/{collection}/{id}` | the record | Admin-only (auth required), validated with the same rules as `validateLiveEvents.ts` |

```yaml
openapi: 3.1.0
info: { title: Pocket Tracker Live Events API, version: 1.0.0 }
paths:
  /v1/live-events:
    get:
      summary: Everything the Live Events page needs
      responses:
        "200":
          description: OK
          headers:
            Cache-Control: { schema: { type: string, example: "public, max-age=300, stale-while-revalidate=3600" } }
            ETag: { schema: { type: string } }
          content:
            application/json:
              schema: { $ref: "#/components/schemas/LiveEventsData" }
components:
  schemas:
    InfoStatus: { type: string, enum: [confirmed, rumored, leaked] }
    Likelihood: { type: string, enum: [high, possible, speculation] }
    SourceRef:
      type: object
      required: [label, url]
      properties: { label: { type: string }, url: { type: string, format: uri } }
    LiveEvent:
      type: object
      required: [id, name, kind, status, startsAt, summary, rewards, prep, sources]
      properties:
        id: { type: string, pattern: "^[a-z0-9]+(-[a-z0-9]+)*$" }
        name: { type: string }
        kind: { type: string, enum: [chapter-finale, season-finale, live-event, concert, seasonal-event] }
        status: { $ref: "#/components/schemas/InfoStatus" }
        startsAt: { type: string, format: date-time }
        doorsOpenAt: { type: string, format: date-time }
        endsAt: { type: string, format: date-time }
        expectedDurationMinutes: { type: integer, minimum: 1 }
        timeTbd: { type: boolean }
        summary: { type: string }
        closes: { type: string }
        opens: { type: string }
        replay: { type: [boolean, "null"] }
        rewards:
          type: array
          items:
            type: object
            required: [name, how, status]
            properties:
              name: { type: string }
              how: { type: string }
              from: { type: string, format: date-time }
              to: { type: string, format: date-time }
              status: { $ref: "#/components/schemas/InfoStatus" }
        prep: { type: array, items: { type: string } }
        sources: { type: array, items: { $ref: "#/components/schemas/SourceRef" } }
    Prediction:
      type: object
      required: [id, category, title, confidence, evidence, reasoning, impact, basis]
      properties:
        id: { type: string }
        category: { type: string, enum: [storyline, map, teaser, theory, collab, mechanics, theme, schedule] }
        title: { type: string }
        confidence: { type: integer, minimum: 0, maximum: 100 }
        evidence: { type: array, minItems: 1, items: { type: string } }
        reasoning: { type: string }
        impact: { type: string }
        basis: { $ref: "#/components/schemas/InfoStatus" }
        sources: { type: array, items: { $ref: "#/components/schemas/SourceRef" } }
    # TimelineStage, ChapterSignal, ChecklistItem, ArchiveEvent and LiveEventsData mirror src/types/liveEvents.ts
```

Conventions: times in ISO-8601 with an offset; every response includes `updatedAt`; clock-dependent fields (`phase`, `currentStageId`) are computed per request and never stored; additive changes only within `v1`.

---

## 7. Keeping it current

The page stays correct on its own as time passes: phases, countdowns and the current stage are all derived. Content still needs refreshing around each event:

- **Before an event:** confirm times and rewards, and move rumoured/leaked items to `confirmed` once Epic posts them.
- **After it:** archive the finale, roll the timeline to the next cycle, reset `seenThisCycle`, and replace the predictions.
- **Automation:** add `public/data/live-events.json` to the every-3-days data-refresh task with the same "never invent, always cite, label confidence" rules.
