import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { initAnalytics } from "../analytics/track";
import { registerServiceWorker } from "../notifications/client";
import "../pwa/install";
import "../styles/global.css";
import "../styles/dashboard.css";
import "../styles/art.css";
import "./live.css";
import { LiveEventsPage } from "./LiveEventsPage";

if (import.meta.env.PROD && "serviceWorker" in navigator) {
  window.addEventListener("load", () => void registerServiceWorker());
}

initAnalytics(() => {
  try {
    return JSON.parse(localStorage.getItem("fortnite-pocket-event-tracker:alerts") ?? "{}").enabled === true && Notification.permission === "granted";
  } catch {
    return false;
  }
}, "live-events");

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <LiveEventsPage />
  </StrictMode>,
);
