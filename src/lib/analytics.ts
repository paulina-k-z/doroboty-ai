import posthog from "posthog-js";

// Public project token (PostHog "Default project", org PK, EU Cloud). It is a
// write-only ingestion key meant to ship in frontend code, not a secret.
const POSTHOG_TOKEN = "phc_q354B9fnycxMoz5vBd6EZeYY8hGcptDxDHNJugBNKL2J";
const POSTHOG_HOST = "https://eu.i.posthog.com";

/** PostHog skips clicks inside elements with this class. */
export const NO_CAPTURE = "ph-no-capture";

// Routes where people type or see persona data: workspace (profile, CV,
// applications, notes, candidates), person picker and the application form.
const PRIVATE_ROUTE_PREFIXES = ["/app", "/auth", "/aplikuj"];

export function isPrivateRoute(pathname: string): boolean {
  return PRIVATE_ROUTE_PREFIXES.some((p) => pathname === p || pathname.startsWith(`${p}/`));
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
 * localStorage) and no person profiles. Sends pageviews, page leaves and
 * clicks on links/buttons outside `NO_CAPTURE` areas; autocapture never records input values and
 * change/submit events are excluded. No session replay, surveys or flags.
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
    disable_session_recording: true,
    disable_surveys: true,
    advanced_disable_flags: true,
  });
}
