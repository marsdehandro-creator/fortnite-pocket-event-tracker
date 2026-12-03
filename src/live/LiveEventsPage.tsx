import { useCallback, useEffect, useMemo, useState } from "react";
import { AlertsDialog } from "../components/AlertsDialog";
import { BackgroundArt } from "../components/BackgroundArt";
import { Footer } from "../components/Footer";
import { InstallDialog } from "../components/InstallDialog";
import type { FocusKind } from "../components/Panel";
import { SearchDialog } from "../components/SearchDialog";
import { TopBar } from "../components/TopBar";
import { track } from "../analytics/track";
import { useAlerts } from "../hooks/useAlerts";
import { useLiveEvents } from "../hooks/useLiveEvents";
import { useLiveStatus } from "../hooks/useLiveStatus";
import { useNow } from "../hooks/useNow";
import { useTournaments } from "../hooks/useTournaments";
import { useTrackerData } from "../hooks/useTrackerData";
import { promptInstall, useInstallMode } from "../pwa/install";
import { featuredEvent, laterEvents } from "../utils/liveEvents";
import { siteUrl } from "../utils/siteUrl";
import { getScheduleStatus, type StatusTone } from "../utils/status";
import { formatSASTDateTime } from "../utils/time";
import { ChapterTracker, EventArchive, HeroCountdown, Predictions, PrepChecklist, SectionHead, SeasonTimeline, UpcomingEventCard } from "./sections";

const LIVE_TONE: Record<string, StatusTone> = { online: "green", degraded: "orange", maintenance: "red", down: "red" };

const JUMPS = [
  { id: "next-event", label: "Next event" },
  { id: "timeline", label: "Timeline" },
  { id: "chapter-signs", label: "Chapter signs" },
  { id: "whats-next", label: "What's next" },
  { id: "prep", label: "Prep checklist" },
  { id: "archive", label: "Archive" },
];

/** Search results open on the home page, where each record lives. */
function openOnHome(kind: FocusKind, id: string) {
  const home = siteUrl("./");
  if (kind === "event") location.href = `${home}?event=${encodeURIComponent(id)}#events`;
  else if (kind === "update") location.href = `${home}?update=${encodeURIComponent(id)}#updates`;
  else if (kind === "change") location.href = `${home}?intel=1#season-intel`;
  else location.href = `${home}#${kind === "poi" ? "landing" : "discoveries"}`;
}

export function LiveEventsPage() {
  const now = useNow();
  const live = useLiveEvents();
  const { data: baseData } = useTrackerData();
  const tournaments = useTournaments();
  const data = useMemo(() => (tournaments.events.length ? { ...baseData, events: tournaments.events } : baseData), [baseData, tournaments.events]);
  const status = useLiveStatus();
  const alerts = useAlerts(tournaments.events, data.updates);
  const installMode = useInstallMode();
  const [searchOpen, setSearchOpen] = useState(false);
  const [alertsOpen, setAlertsOpen] = useState(false);
  const [installOpen, setInstallOpen] = useState(false);
  const tone = status.status ? LIVE_TONE[status.status.level] : getScheduleStatus(data.updates, now).tone;

  const install = useCallback(() => {
    if (installMode === "prompt") void promptInstall();
    else if (installMode === "ios") {
      track("install_click", { mode: "ios" });
      setInstallOpen(true);
    }
  }, [installMode]);

  // "/" opens search, as on the home page.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (e.key !== "/" || e.metaKey || e.ctrlKey || target?.closest?.("input, textarea, select, [contenteditable]")) return;
      e.preventDefault();
      setSearchOpen(true);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  const d = live.data;
  const featured = d ? featuredEvent(d.events, now) : null;
  const later = d ? laterEvents(d.events, featured?.event.id, now) : [];

  return (
    <>
      <BackgroundArt />
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <TopBar
        page="live-events"
        now={now}
        tone={tone}
        onSearch={() => setSearchOpen(true)}
        onOpenSeasonIntel={() => (location.href = `${siteUrl("./")}?intel=1#season-intel`)}
        onOpenAlerts={() => {
          track("alerts_open", {});
          setAlertsOpen(true);
        }}
        alertsOn={alerts.prefs.enabled && alerts.permission === "granted"}
        canInstall={installMode !== null}
        onInstall={install}
      />

      <main id="main" className="page live-page">
        <section className="live-hero" aria-labelledby="live-title">
          <div className="live-hero__copy">
            <p className="live-eyebrow">Live events · chapter timeline</p>
            <h1 id="live-title" className="live-hero__title">
              Fortnite Live Events <span>&amp; What's Next</span>
            </h1>
            <p className="live-hero__sub">
              Get ready for the next live event, season change or chapter ending: when it happens, what you get, how to prepare and what's likely to come after.
              Confirmed facts, rumours and leaks are always labelled.
            </p>
            {d && (
              <p className="era-chip">
                <span className="dot dot--green dot--pulse" /> Now: {d.currentEra}
              </p>
            )}
          </div>
          <HeroCountdown featured={featured} now={now} />
        </section>

        <nav className="jump-bar" aria-label="Jump to section">
          {JUMPS.map((j) => (
            <a key={j.id} href={`#${j.id}`}>
              {j.label}
            </a>
          ))}
        </nav>

        {live.status === "loading" && <p className="live-empty">Loading live events…</p>}
        {live.status === "error" && <p className="live-empty">Live events couldn't load right now. Check your connection and refresh.</p>}

        {d && (
          <>
            <section className="live-section" aria-labelledby="next-event">
              <SectionHead id="next-event" eyebrow="Upcoming" title="Next live event" />
              <UpcomingEventCard event={featured?.event ?? null} later={later} now={now} />
            </section>

            <section className="live-section" aria-labelledby="timeline">
              <SectionHead
                id="timeline"
                eyebrow="How a season ends"
                title="Event timeline"
                intro="Every season change follows the same rhythm. Tap a stage to see what usually happens, what to watch for and past examples. The highlighted stage is where we are now."
              />
              <SeasonTimeline stages={d.timeline} now={now} />
            </section>

            <section className="live-section" aria-labelledby="chapter-signs">
              <SectionHead
                id="chapter-signs"
                eyebrow="Chapter change tracker"
                title="Signs a chapter is ending"
                intro="The tell-tale signs Epic and the community give off before a chapter ends, rated by how reliable they are, and whether each one has shown up this time."
              />
              <ChapterTracker signals={d.signals} />
            </section>

            <section className="live-section" aria-labelledby="whats-next">
              <SectionHead
                id="whats-next"
                eyebrow="Predictions"
                title="What to expect next"
                intro="Our best reading of the storyline, map, teasers, leaks and theories. Each prediction shows how confident it is and what it's based on."
              />
              <Predictions predictions={d.predictions} />
            </section>

            <section className="live-section" aria-labelledby="prep">
              <SectionHead id="prep" eyebrow="Be ready" title="Event preparation checklist" intro="Ticks are saved on this device for this event." />
              <PrepChecklist items={d.checklist} eventId={featured?.event.id ?? "general"} />
            </section>

            <section className="live-section" aria-labelledby="archive">
              <SectionHead id="archive" eyebrow="History" title="Historical event archive" intro="The events that ended chapters, and what they changed." />
              <EventArchive archive={d.archive} />
            </section>

            <p className="live-updated">
              Live events data updated {formatSASTDateTime(d.updatedAt)}. Every item links its source. Times are in South African time.
            </p>
          </>
        )}
      </main>
      <Footer data={data} />
      <AlertsDialog open={alertsOpen} onClose={() => setAlertsOpen(false)} alerts={alerts} events={tournaments.events} updates={data.updates} now={now} />
      <InstallDialog open={installOpen} onClose={() => setInstallOpen(false)} />
      <SearchDialog open={searchOpen} data={data} onClose={() => setSearchOpen(false)} onSelect={openOnHome} />
    </>
  );
}
