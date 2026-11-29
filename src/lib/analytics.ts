import posthog from "posthog-js";
import { useLocation } from "react-router";

// Public project token (PostHog "Default project", org PK, EU Cloud). It is a
// write-only ingestion key meant to ship in frontend code, not a secret.
const POSTHOG_TOKEN = "phc_q354B9fnycxMoz5vBd6EZeYY8hGcptDxDHNJugBNKL2J";
const POSTHOG_HOST = "https://eu.i.posthog.com";

/** PostHog skips clicks inside, and blanks out in recordings, elements with this class. */
export const NO_CAPTURE = "ph-no-capture";

// Routes where people type or see persona data: workspace (profile, CV,
// applications, notes, candidates), person picker and the application form.
const PRIVATE_ROUTE_PREFIXES = ["/app", "/auth", "/aplikuj"];

export function isPrivateRoute(pathname: string): boolean {
  return PRIVATE_ROUTE_PREFIXES.some((p) => pathname === p || pathname.startsWith(`${p}/`));
}

/**
 * Class for popups (dialogs, alert dialogs, select lists) that render in a
 * portal outside `<main>`: on private routes they must be excluded as well.
 */
export function usePrivateAreaClass(): string | undefined {
  const { pathname } = useLocation();
  return isPrivateRoute(pathname) ? NO_CAPTURE : undefined;
}

const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "[::1]", "::1"]);

/** Track only production builds served from a non-local host. */
export function shouldTrack(hostname: string, isProductionBuild: boolean): boolean {
  if (!isProductionBuild) return false;
  if (LOCAL_HOSTS.has(hostname)) return false;
  return !hostname.endsWith(".localhost") && !hostname.endsWith(".test");
}

/**
 * Cookieless, anonymous analytics: in-memory persistence (no cookies or
 * localStorage) and no person profiles. Sends pageviews, page leaves, clicks
 * on links/buttons and session recordings. Autocapture never records input
 * values and skips change/submit events. Recordings mask every input value
 * and replace `NO_CAPTURE` areas (private routes, persona names) with an
 * empty placeholder; console logs, network requests and performance timings are not recorded.
 * Remote config stays enabled because the recording switch lives in the
 * PostHog project settings.
 */
export function initAnalytics(): void {
  if (!shouldTrack(window.location.hostname, import.meta.env.PROD)) return;
  posthog.init(POSTHOG_TOKEN, {
    api_host: POSTHOG_HOST,
    persistence: "memory",
    person_profiles: "identified_only",
    autocapture: {
      dom_event_allowlist: ["click"],
      element_allowlist: ["a", "button"],
    },
    capture_dead_clicks: false,
    enable_heatmaps: false,
    capture_pageview: "history_change",
    capture_pageleave: true,
    session_recording: {
      maskAllInputs: true,
      blockClass: NO_CAPTURE,
    },
    enable_recording_console_log: false,
    capture_performance: false,
    disable_surveys: true,
  });
}
