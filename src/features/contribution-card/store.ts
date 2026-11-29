import { useSyncExternalStore } from "react";
import raw from "./data/screening.json" with { type: "json" };
import {
  datasetSchema,
  initialSession,
  sessionSchema,
  type ScreeningStatus,
  type Session,
  type UsageKey,
} from "./model";

export const dataset = datasetSchema.parse(raw);
export const SESSION_KEY = "doroboty.karta-wkladu.v1";

function storage(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

function read(): Session {
  try {
    const value = storage()?.getItem(SESSION_KEY);
    if (!value) return initialSession(dataset);
    const parsed = sessionSchema.parse(JSON.parse(value));
    const known = new Set(dataset.jobs.map((j) => j.id));
    if (!known.has(parsed.cardJobId) || !known.has(parsed.firstJobId))
      return initialSession(dataset);
    return parsed;
  } catch {
    return initialSession(dataset);
  }
}

let current: Session | null = null;
let persistFailed = false;
const listeners = new Set<() => void>();

function snapshot() {
  current ??= read();
  return current;
}

function commit(next: Session) {
  current = sessionSchema.parse(next);
  try {
    storage()?.setItem(SESSION_KEY, JSON.stringify(current));
    persistFailed = !storage();
  } catch {
    persistFailed = true;
  }
  listeners.forEach((notify) => notify());
}

function update(mutate: (draft: Session) => void) {
  const draft = structuredClone(snapshot());
  mutate(draft);
  commit(draft);
}

function jobRecord(draft: Session, jobId: string) {
  return (draft.jobs[jobId] ??= { usage: {} });
}

export const sessionActions = {
  setStatus(applicationId: string, status: ScreeningStatus) {
    update((d) => {
      d.statuses[applicationId] = { status, at: new Date().toISOString() };
    });
  },
  start(jobId: string) {
    if (snapshot().jobs[jobId]?.startedAt) return;
    update((d) => {
      jobRecord(d, jobId).startedAt = new Date().toISOString();
    });
  },
  finish(jobId: string) {
    update((d) => {
      jobRecord(d, jobId).finishedAt = new Date().toISOString();
    });
  },
  track(jobId: string, key: UsageKey) {
    update((d) => {
      const usage = jobRecord(d, jobId).usage;
      usage[key] = Math.min((usage[key] ?? 0) + 1, 10000);
    });
  },
  configure(cardJobId: string, firstJobId: string) {
    update((d) => {
      d.cardJobId = cardJobId;
      d.firstJobId = firstJobId;
    });
  },
  reset() {
    const { cardJobId, firstJobId } = snapshot();
    commit({ ...initialSession(dataset), cardJobId, firstJobId });
  },
};

function subscribe(notify: () => void) {
  listeners.add(notify);
  const onStorage = (event: StorageEvent) => {
    if (event.key !== SESSION_KEY) return;
    current = read();
    notify();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(notify);
    window.removeEventListener("storage", onStorage);
  };
}

export function useSession() {
  return useSyncExternalStore(subscribe, snapshot, snapshot);
}

export function sessionPersistFailed() {
  return persistFailed;
}

export function jobsInOrder(session: Session) {
  return [...dataset.jobs].sort(
    (a, b) => Number(b.id === session.firstJobId) - Number(a.id === session.firstJobId),
  );
}

export function applicationsFor(jobId: string) {
  return dataset.applications.filter((a) => a.jobId === jobId);
}
