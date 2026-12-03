import { useEffect, useMemo, useState, type ReactNode } from "react";
import { usePersistentState } from "../hooks/usePersistentState";
import type { ArchiveEvent, ChapterSignal, ChecklistItem, InfoStatus, LiveEvent, Likelihood, Prediction, SignalCategory, TimelineStage } from "../types/liveEvents";
import { getCountdown } from "../utils/countdown";
import { currentStageIndex, eventPhase, INFO_STATUS_LABEL, LIKELIHOOD_META, likelihoodOf, sortPredictions, stageState } from "../utils/liveEvents";
import { formatSASTDateTime, formatSASTShortDate, formatSASTTime, SAST_LABEL } from "../utils/time";

// ----------------------------------------------------------------------------- shared bits

export function StatusBadge({ status }: { status: InfoStatus }) {
  const icon = status === "confirmed" ? "✓" : status === "leaked" ? "◐" : "?";
  return (
    <span className={`info-badge info-badge--${status}`}>
      <span aria-hidden="true">{icon}</span> {INFO_STATUS_LABEL[status]}
    </span>
  );
}

export function LikelihoodBadge({ likelihood }: { likelihood: Likelihood }) {
  const m = LIKELIHOOD_META[likelihood];
  return (
    <span className={`likely likely--${likelihood}`}>
      <span aria-hidden="true">{m.emoji}</span> {m.label}
    </span>
  );
}

export function SectionHead({ id, eyebrow, title, intro }: { id: string; eyebrow: string; title: string; intro?: ReactNode }) {
  return (
    <header className="live-section__head">
      <p className="live-eyebrow">{eyebrow}</p>
      <h2 id={id} className="live-section__title">
        {title}
      </h2>
      {intro && <p className="live-section__intro">{intro}</p>}
    </header>
  );
}

const yearDate = (iso: string) => `${formatSASTShortDate(iso)} ${new Date(iso).getUTCFullYear()}`;
const timeRange = (from?: string, to?: string) =>
  from && to
    ? `${formatSASTShortDate(from)} ${formatSASTTime(from)} – ${formatSASTShortDate(from) === formatSASTShortDate(to) ? "" : `${formatSASTShortDate(to)} `}${formatSASTTime(to)} ${SAST_LABEL}`
    : "";

// ----------------------------------------------------------------------------- 1. hero countdown

/** Animated countdown: each digit re-mounts when it changes, which replays a short tick animation (off for reduced motion). */
function Digits({ value, unit }: { value: number; unit: string }) {
  const text = String(value).padStart(2, "0");
  return (
    <span className="big-countdown__unit">
      <span className="big-countdown__value" aria-hidden="true">
        {text.split("").map((d, i) => (
          <span key={`${i}-${d}`} className="big-countdown__digit">
            {d}
          </span>
        ))}
      </span>
      <span className="big-countdown__label">{unit}</span>
    </span>
  );
}

export function HeroCountdown({ featured, now }: { featured: { event: LiveEvent; confirmed: boolean } | null; now: number }) {
  if (!featured) {
    return (
      <div className="hero-countdown hero-countdown--empty">
        <p className="hero-countdown__label">Next confirmed live event</p>
        <p className="hero-countdown__title">Nothing confirmed yet</p>
        <p className="hero-countdown__meta">Epic usually announces finales 1–2 weeks ahead. This page updates when it does.</p>
      </div>
    );
  }
  const { event: e, confirmed } = featured;
  if (!confirmed) {
    return (
      <div className="hero-countdown hero-countdown--empty">
        <p className="hero-countdown__label">No confirmed live event yet · next on the radar</p>
        <p className="hero-countdown__title">
          {e.name} <StatusBadge status={e.status} />
        </p>
        <p className="hero-countdown__meta">
          {e.timeTbd ? `${formatSASTShortDate(e.startsAt)} (time not announced)` : formatSASTDateTime(e.startsAt)} — not confirmed by Epic, so no countdown.
        </p>
      </div>
    );
  }
  const phase = eventPhase(e, now);
  const c = getCountdown(e.startsAt, now);
  const doors = e.doorsOpenAt ? getCountdown(e.doorsOpenAt, now) : null;
  return (
    <div className={`hero-countdown hero-countdown--${phase}`}>
      <p className="hero-countdown__label">
        {phase === "live" ? "Happening now" : phase === "doors-open" ? "Doors are open — join now" : "Next confirmed live event"}
      </p>
      <p className="hero-countdown__title">
        {e.name} <StatusBadge status={e.status} />
      </p>
      {phase === "live" ? (
        <p className="hero-countdown__live">
          <span className="dot dot--red dot--pulse" /> Live in Fortnite right now
        </p>
      ) : (
        <div className="big-countdown" role="timer" aria-label={`Starts in ${c.days} days ${c.hours} hours ${c.minutes} minutes`}>
          <Digits value={c.days} unit="days" />
          <Digits value={c.hours} unit="hrs" />
          <Digits value={c.minutes} unit="min" />
          <Digits value={c.seconds} unit="sec" />
        </div>
      )}
      <p className="hero-countdown__meta">
        {e.doorsOpenAt && <>Doors {formatSASTTime(e.doorsOpenAt)} · </>}Show {formatSASTDateTime(e.startsAt)}
        {doors && !doors.isPast && phase === "upcoming" && <> · doors open in {doors.days ? `${doors.days}d ` : ""}{doors.hours}h {doors.minutes}m</>}
      </p>
    </div>
  );
}

// ----------------------------------------------------------------------------- 2. upcoming event card

export function UpcomingEventCard({ event: e, later, now }: { event: LiveEvent | null; later: LiveEvent[]; now: number }) {
  if (!e) return <p className="live-empty">No upcoming live events are listed right now.</p>;
  const phase = eventPhase(e, now);
  return (
    <div className="live-grid live-grid--event">
      <article className="glow-card event-card">
        <div className="event-card__top">
          <StatusBadge status={e.status} />
          <span className="kind-chip">{e.kind.replace("-", " ")}</span>
          {e.replay === false && <span className="kind-chip">One-time only</span>}
          {phase !== "upcoming" && <span className={`phase-chip phase-chip--${phase}`}>{phase === "live" ? "Live now" : "Doors open"}</span>}
        </div>
        <h3 className="event-card__name">{e.name}</h3>
        <p className="event-card__when">
          {e.timeTbd ? `${formatSASTShortDate(e.startsAt)} · time not announced` : formatSASTDateTime(e.startsAt)}
          {e.doorsOpenAt && <span className="event-card__doors"> · doors {formatSASTTime(e.doorsOpenAt)}</span>}
        </p>
        {(e.closes || e.opens) && (
          <p className="event-card__transition">
            {e.closes && <span>Ends {e.closes}</span>}
            {e.closes && e.opens && <span aria-hidden="true"> → </span>}
            {e.opens && <span>Begins {e.opens}</span>}
          </p>
        )}
        <p className="event-card__summary">{e.summary}</p>

        <h4 className="event-card__sub">Rewards</h4>
        <ul className="reward-list">
          {e.rewards.map((r) => (
            <li key={r.name} className="reward">
              <div className="reward__head">
                <strong>{r.name}</strong>
                {r.status !== "confirmed" && <StatusBadge status={r.status} />}
              </div>
              <p>{r.how}</p>
              {r.from && r.to && <p className="reward__window">{timeRange(r.from, r.to)}</p>}
            </li>
          ))}
        </ul>

        <h4 className="event-card__sub">How to prepare</h4>
        <ol className="prep-steps">
          {e.prep.map((p) => (
            <li key={p}>{p}</li>
          ))}
        </ol>

        <p className="event-card__sources">
          Sources:{" "}
          {e.sources.map((s, i) => (
            <span key={s.url}>
              {i > 0 && " · "}
              <a href={s.url} target="_blank" rel="noopener noreferrer">
                {s.label} ↗
              </a>
            </span>
          ))}
        </p>
      </article>

      <aside className="glow-card later-card" aria-label="Also coming up">
        <h3 className="later-card__title">Also on the radar</h3>
        {later.length === 0 ? (
          <p className="live-muted">Nothing else announced or leaked yet.</p>
        ) : (
          <ul className="later-list">
            {later.map((l) => (
              <li key={l.id}>
                <div className="later-list__head">
                  <strong>{l.name}</strong>
                  <StatusBadge status={l.status} />
                </div>
                <p className="later-list__when">{l.timeTbd ? `${formatSASTShortDate(l.startsAt)} · time TBD` : formatSASTDateTime(l.startsAt)}</p>
                <p className="later-list__summary">{l.summary}</p>
              </li>
            ))}
          </ul>
        )}
        <div className="trust-key">
          <p className="trust-key__title">How to read the labels</p>
          <p>
            <StatusBadge status="confirmed" /> Epic announced it
          </p>
          <p>
            <StatusBadge status="rumored" /> Reported, not confirmed
          </p>
          <p>
            <StatusBadge status="leaked" /> From dataminers or leakers
          </p>
        </div>
      </aside>
    </div>
  );
}

// ----------------------------------------------------------------------------- 3. interactive timeline

function useWide(query = "(min-width: 900px)") {
  const [wide, setWide] = useState(() => typeof window !== "undefined" && window.matchMedia?.(query).matches);
  useEffect(() => {
    const mq = window.matchMedia?.(query);
    if (!mq) return;
    const on = () => setWide(mq.matches);
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, [query]);
  return wide;
}

const STAGE_ICON: Record<TimelineStage["kind"], string> = {
  "current-season": "◆",
  "build-up": "▲",
  teasers: "✦",
  "live-event": "★",
  downtime: "⏸",
  "new-season": "➜",
};

function StageDetail({ stage, asTab }: { stage: TimelineStage; asTab: boolean }) {
  return (
    <div className="stage-detail" id={`stage-${stage.id}`} role={asTab ? "tabpanel" : "region"} aria-label={stage.title}>
      {stage.thisCycle && (
        <p className="stage-detail__now">
          <strong>This cycle:</strong> {stage.thisCycle}
        </p>
      )}
      <div className="stage-detail__grid">
        <div>
          <h4>What usually happens</h4>
          <p>{stage.usually}</p>
          <h4>Expected announcements</h4>
          <p className="chip-row">
            {stage.announcements.map((a) => (
              <span key={a} className="kind-chip">
                {a}
              </span>
            ))}
          </p>
        </div>
        <div>
          <h4>What to watch for</h4>
          <ul className="tick-list">
            {stage.watchFor.map((w) => (
              <li key={w}>{w}</li>
            ))}
          </ul>
        </div>
        <div>
          <h4>From past seasons</h4>
          <ul className="example-list">
            {stage.examples.map((x) => (
              <li key={x.label}>
                <strong>{x.label}</strong>
                <span>{x.text}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}

export function SeasonTimeline({ stages, now }: { stages: TimelineStage[]; now: number }) {
  const current = currentStageIndex(stages, now);
  const [selected, setSelected] = useState<string | null>(null);
  const wide = useWide();
  const active = stages.find((s) => s.id === selected) ?? stages[Math.max(0, current)];
  if (!stages.length || !active) return null;

  return (
    <div className={`timeline${wide ? " timeline--wide" : ""}`}>
      {/* Wide: a tab strip with one detail panel. Narrow: an accordion with the detail under the open stage. */}
      <ol className="timeline__track" role={wide ? "tablist" : undefined} aria-label="Season-to-season timeline">
        {stages.map((s, i) => {
          const state = stageState(i, current);
          const isActive = s.id === active.id;
          return (
            <li key={s.id} className={`timeline__stage timeline__stage--${state}${isActive ? " is-active" : ""}`}>
              <button
                type="button"
                role={wide ? "tab" : undefined}
                aria-selected={wide ? isActive : undefined}
                aria-expanded={wide ? undefined : isActive}
                aria-controls={`stage-${s.id}`}
                className="timeline__node"
                onClick={() => setSelected(s.id)}
              >
                <span className="timeline__dot" aria-hidden="true">
                  {state === "done" ? "✓" : STAGE_ICON[s.kind]}
                </span>
                <span className="timeline__text">
                  <span className="timeline__title">{s.title}</span>
                  <span className="timeline__date">
                    {state === "current" ? "Now · " : ""}
                    {s.startsAt ? `${s.estimated ? "Expected " : ""}${formatSASTShortDate(s.startsAt)}` : "Date TBC"}
                  </span>
                </span>
              </button>
              {!wide && isActive && <StageDetail stage={s} asTab={false} />}
            </li>
          );
        })}
      </ol>
      {wide && <StageDetail stage={active} asTab />}
    </div>
  );
}

// ----------------------------------------------------------------------------- 4. chapter change tracker

const SIGNAL_GROUPS: { id: SignalCategory; title: string }[] = [
  { id: "epic-indicator", title: "Epic's indicators" },
  { id: "event-pattern", title: "Live event patterns" },
  { id: "map", title: "Map changes" },
  { id: "story", title: "Storyline clues" },
  { id: "community", title: "Community speculation" },
];

type LikelihoodFilter = "all" | Likelihood;
const LIKELIHOOD_FILTERS: LikelihoodFilter[] = ["all", "high", "possible", "speculation"];
const filterLabel = (f: LikelihoodFilter) => (f === "all" ? "All" : `${LIKELIHOOD_META[f].emoji} ${LIKELIHOOD_META[f].label}`);

function LikelihoodFilterRow({ value, onChange, counts, label }: { value: LikelihoodFilter; onChange: (v: LikelihoodFilter) => void; counts: Record<LikelihoodFilter, number>; label: string }) {
  return (
    <div className="segmented" role="group" aria-label={label}>
      {LIKELIHOOD_FILTERS.map((f) => (
        <button key={f} type="button" className="segmented__option" aria-pressed={value === f} onClick={() => onChange(f)}>
          {filterLabel(f)}
          <span className="segmented__count">{counts[f]}</span>
        </button>
      ))}
    </div>
  );
}

export function ChapterTracker({ signals }: { signals: ChapterSignal[] }) {
  const [filter, setFilter] = useState<LikelihoodFilter>("all");
  const seen = signals.filter((s) => s.seenThisCycle).length;
  const counts = useMemo(() => {
    const c = { all: signals.length, high: 0, possible: 0, speculation: 0 } as Record<LikelihoodFilter, number>;
    signals.forEach((s) => c[s.likelihood]++);
    return c;
  }, [signals]);
  const shown = signals.filter((s) => filter === "all" || s.likelihood === filter);

  return (
    <div className="tracker">
      <div className="glow-card tracker__summary">
        <div>
          <p className="tracker__count">
            <strong>{seen}</strong> of {signals.length} signs seen this cycle
          </p>
          <div className="meter" role="img" aria-label={`${seen} of ${signals.length} signs seen`}>
            <span style={{ width: `${signals.length ? (seen / signals.length) * 100 : 0}%` }} />
          </div>
        </div>
        <div className="tracker__legend">
          <LikelihoodBadge likelihood="high" />
          <LikelihoodBadge likelihood="possible" />
          <LikelihoodBadge likelihood="speculation" />
        </div>
      </div>
      <LikelihoodFilterRow value={filter} onChange={setFilter} counts={counts} label="Filter signs by likelihood" />
      {SIGNAL_GROUPS.map((g) => {
        const items = shown.filter((s) => s.category === g.id);
        if (!items.length) return null;
        return (
          <div key={g.id} className="signal-group">
            <h3 className="signal-group__title">{g.title}</h3>
            <ul className="signal-grid">
              {items.map((s) => (
                <li key={s.id} className={`glow-card signal${s.seenThisCycle ? " signal--seen" : ""}`}>
                  <div className="signal__top">
                    <LikelihoodBadge likelihood={s.likelihood} />
                    <span className={`seen-chip${s.seenThisCycle ? " seen-chip--yes" : ""}`}>{s.seenThisCycle ? "✓ Seen this cycle" : "Not seen yet"}</span>
                  </div>
                  <h4 className="signal__title">{s.title}</h4>
                  <p className="signal__desc">{s.description}</p>
                  {s.evidence && (
                    <p className="signal__evidence">
                      <strong>This cycle:</strong> {s.evidence}
                    </p>
                  )}
                  {s.sourceUrl && (
                    <a className="source-link" href={s.sourceUrl} target="_blank" rel="noopener noreferrer">
                      Source ↗
                    </a>
                  )}
                </li>
              ))}
            </ul>
          </div>
        );
      })}
    </div>
  );
}

// ----------------------------------------------------------------------------- 5. predictions

const CATEGORY_LABEL: Record<Prediction["category"], string> = {
  storyline: "Storyline",
  map: "Map",
  teaser: "Epic teaser",
  theory: "Community theory",
  collab: "Collaboration",
  mechanics: "Weapons & mechanics",
  theme: "Season theme",
  schedule: "Schedule",
};
const BASIS_LABEL: Record<InfoStatus, string> = { confirmed: "Built on confirmed info", rumored: "Built on rumours", leaked: "Built on leaks" };

export function Predictions({ predictions }: { predictions: Prediction[] }) {
  const [filter, setFilter] = useState<LikelihoodFilter>("all");
  const sorted = useMemo(() => sortPredictions(predictions), [predictions]);
  const counts = useMemo(() => {
    const c = { all: predictions.length, high: 0, possible: 0, speculation: 0 } as Record<LikelihoodFilter, number>;
    predictions.forEach((p) => c[likelihoodOf(p.confidence)]++);
    return c;
  }, [predictions]);
  const shown = sorted.filter((p) => filter === "all" || likelihoodOf(p.confidence) === filter);

  return (
    <div className="predictions">
      <LikelihoodFilterRow value={filter} onChange={setFilter} counts={counts} label="Filter predictions by likelihood" />
      <ul className="prediction-grid">
        {shown.map((p) => {
          const band = likelihoodOf(p.confidence);
          return (
            <li key={p.id} className={`glow-card prediction prediction--${band}`}>
              <div className="prediction__top">
                <span className="kind-chip">{CATEGORY_LABEL[p.category]}</span>
                <span className={`basis basis--${p.basis}`}>{BASIS_LABEL[p.basis]}</span>
              </div>
              <h3 className="prediction__title">{p.title}</h3>
              <div className="pred-confidence">
                <div className="pred-confidence__row">
                  <strong className="pred-confidence__pct">{p.confidence}%</strong>
                  <LikelihoodBadge likelihood={band} />
                </div>
                <div className={`meter meter--${band}`} role="img" aria-label={`Confidence ${p.confidence}%`}>
                  <span style={{ width: `${p.confidence}%` }} />
                </div>
              </div>
              <h4>Evidence</h4>
              <ul className="tick-list">
                {p.evidence.map((x) => (
                  <li key={x}>{x}</li>
                ))}
              </ul>
              <h4>Reasoning</h4>
              <p>{p.reasoning}</p>
              <h4>Gameplay impact</h4>
              <p>{p.impact}</p>
              {p.sources && p.sources.length > 0 && (
                <p className="prediction__sources">
                  {p.sources.map((s) => (
                    <a key={s.url} className="source-link" href={s.url} target="_blank" rel="noopener noreferrer">
                      {s.label} ↗
                    </a>
                  ))}
                </p>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

// ----------------------------------------------------------------------------- 6. preparation checklist

const isStringArray = (v: unknown): v is string[] => Array.isArray(v) && v.every((x) => typeof x === "string");

export function PrepChecklist({ items, eventId }: { items: ChecklistItem[]; eventId: string }) {
  // Ticks are remembered per event on this device, so a new event starts with a fresh list.
  const [done, setDone] = usePersistentState<string[]>(`prep:${eventId}`, [], isStringArray);
  const count = items.filter((i) => done.includes(i.id)).length;
  const toggle = (id: string) => setDone((d) => (d.includes(id) ? d.filter((x) => x !== id) : [...d, id]));
  return (
    <div className="glow-card checklist">
      <div className="checklist__head">
        <p className="checklist__progress">
          <strong>{count}</strong> of {items.length} done
          {count === items.length && items.length > 0 && <span className="checklist__ready"> · You're event-ready ✓</span>}
        </p>
        {count > 0 && (
          <button type="button" className="text-button" onClick={() => setDone([])}>
            Reset
          </button>
        )}
      </div>
      <div className="meter" role="img" aria-label={`${count} of ${items.length} done`}>
        <span style={{ width: `${items.length ? (count / items.length) * 100 : 0}%` }} />
      </div>
      <ul className="checklist__list">
        {items.map((i) => {
          const checked = done.includes(i.id);
          return (
            <li key={i.id}>
              <label className={`check${checked ? " is-checked" : ""}`}>
                <input type="checkbox" checked={checked} onChange={() => toggle(i.id)} />
                <span className="check__box" aria-hidden="true">
                  {checked ? "✓" : ""}
                </span>
                <span>
                  <span className="check__label">{i.label}</span>
                  {i.detail && <span className="check__detail">{i.detail}</span>}
                </span>
              </label>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

// ----------------------------------------------------------------------------- 7. archive

export function EventArchive({ archive }: { archive: ArchiveEvent[] }) {
  const sorted = [...archive].sort((a, b) => Date.parse(b.date) - Date.parse(a.date));
  return (
    <ul className="archive-grid">
      {sorted.map((a) => (
        <li key={a.id} className="glow-card archive-card">
          <div className="archive-card__top">
            <span className={`kind-chip${a.kind === "chapter-finale" ? " kind-chip--strong" : ""}`}>{a.kind === "chapter-finale" ? "Chapter finale" : "Season finale"}</span>
            <time dateTime={a.date}>{yearDate(a.date)}</time>
          </div>
          <h3 className="archive-card__name">{a.name}</h3>
          <dl className="archive-card__facts">
            <div>
              <dt>Ended</dt>
              <dd>{a.ended}</dd>
            </div>
            <div>
              <dt>Led to</dt>
              <dd>{a.ledTo}</dd>
            </div>
          </dl>
          <p>{a.summary}</p>
          <p className="archive-card__impact">
            <strong>Impact:</strong> {a.impact}
          </p>
          {a.sourceUrl && (
            <a className="source-link" href={a.sourceUrl} target="_blank" rel="noopener noreferrer">
              Source ↗
            </a>
          )}
        </li>
      ))}
    </ul>
  );
}
