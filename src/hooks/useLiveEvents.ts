import { useEffect, useState } from "react";
import type { LiveEventsData } from "../types/liveEvents";
import { siteUrl } from "../utils/siteUrl";
import { parseLiveEvents } from "../utils/validateLiveEvents";

/**
 * Loads public/data/live-events.json at runtime (so new events, predictions and archive entries need no code
 * change), validating every record. Re-checks for a newer deploy when the tab regains focus after 30 minutes.
 */

const REFRESH_AFTER_MS = 30 * 60_000;

export interface LiveEventsState {
  status: "loading" | "ready" | "error";
  data: LiveEventsData | null;
}

export async function loadLiveEvents(signal?: AbortSignal): Promise<LiveEventsData> {
  const res = await fetch(siteUrl("data/live-events.json"), { signal, cache: "no-cache", headers: { Accept: "application/json" } });
  if (!res.ok) throw new Error(`live-events.json: HTTP ${res.status}`);
  const parsed = parseLiveEvents(await res.json());
  if (!parsed) throw new Error("live-events.json: invalid document");
  return parsed;
}

export function useLiveEvents(): LiveEventsState {
  const [state, setState] = useState<LiveEventsState>({ status: "loading", data: null });

  useEffect(() => {
    let lastLoad = 0;
    let controller: AbortController | null = null;
    const load = () => {
      controller?.abort();
      controller = new AbortController();
      const c = controller;
      lastLoad = Date.now();
      loadLiveEvents(c.signal)
        .then((data) => setState({ status: "ready", data }))
        .catch(() => {
          if (!c.signal.aborted) setState((s) => (s.data ? s : { status: "error", data: null }));
        });
    };
    const onVisible = () => {
      if (document.visibilityState === "visible" && Date.now() - lastLoad > REFRESH_AFTER_MS) load();
    };
    load();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      controller?.abort();
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);

  return state;
}
