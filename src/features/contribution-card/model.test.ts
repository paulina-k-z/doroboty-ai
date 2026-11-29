import { describe, expect, it } from "vitest";
import raw from "./data/screening.json" with { type: "json" };
import {
  applyFilters,
  datasetSchema,
  emptyFilters,
  initialSession,
  jobResults,
  sessionSchema,
  sortApplications,
  viewFor,
} from "./model";

const dataset = datasetSchema.parse(raw);

describe("contribution card dataset", () => {
  it("has two equivalent jobs with 3 technical picks and 2 traps each", () => {
    for (const job of dataset.jobs) {
      const apps = dataset.applications.filter((a) => a.jobId === job.id);
      expect(apps).toHaveLength(10);
      expect(apps.filter((a) => a.truth.kind === "tech_pick")).toHaveLength(3);
      expect(apps.filter((a) => a.truth.kind === "trap")).toHaveLength(2);
      for (const a of apps)
        expect(a.truth.technicalDecision).toBe(
          a.truth.kind === "tech_pick" ? "continue" : "reject",
        );
    }
  });
  it("uses unique names and application dates", () => {
    const names = dataset.applications.map((a) => a.name);
    expect(new Set(names).size).toBe(names.length);
    for (const job of dataset.jobs) {
      const dates = dataset.applications.filter((a) => a.jobId === job.id).map((a) => a.appliedAt);
      expect(new Set(dates).size).toBe(dates.length);
    }
  });
});

describe("contribution card operations", () => {
  const apps = dataset.applications.filter((a) => a.jobId === dataset.jobs[0].id);
  it("filters by criterion and status", () => {
    const met = applyFilters(
      apps,
      { ...emptyFilters, criteria: { ...emptyFilters.criteria, usage_check: "met" } },
      {},
    );
    expect(met.every((a) => a.evaluations.usage_check.met)).toBe(true);
    const first = apps[0];
    const statuses = { [first.id]: { status: "hold" as const, at: "2026-11-21T10:00:00.000Z" } };
    expect(applyFilters(apps, { ...emptyFilters, status: "hold" }, statuses)).toEqual([first]);
    expect(applyFilters(apps, { ...emptyFilters, status: "none" }, statuses)).not.toContain(first);
  });
  it("sorts by date by default and puts met criteria first without totals", () => {
    const byDate = sortApplications(apps, "date");
    expect(byDate.map((a) => a.appliedAt)).toEqual(
      [...apps.map((a) => a.appliedAt)].sort().reverse(),
    );
    const byCriterion = sortApplications(apps, "failure");
    const firstUnmet = byCriterion.findIndex((a) => !a.evaluations.failure.met);
    if (firstUnmet >= 0)
      expect(byCriterion.slice(firstUnmet).every((a) => !a.evaluations.failure.met)).toBe(true);
  });
  it("assigns views and computes facilitator results", () => {
    const session = sessionSchema.parse(initialSession(dataset));
    expect(viewFor(session, session.cardJobId)).toBe("card");
    const other = dataset.jobs.find((j) => j.id !== session.cardJobId)!;
    expect(viewFor(session, other.id)).toBe("today");
    const pick = apps.find((a) => a.truth.kind === "tech_pick")!;
    const trap = apps.find((a) => a.truth.kind === "trap")!;
    session.statuses[pick.id] = { status: "invite", at: "2026-11-21T10:00:00.000Z" };
    session.statuses[trap.id] = { status: "invite", at: "2026-11-21T10:01:00.000Z" };
    session.jobs[apps[0].jobId] = {
      startedAt: "2026-11-21T10:00:00.000Z",
      finishedAt: "2026-11-21T10:09:30.000Z",
      usage: {},
    };
    expect(jobResults(apps, session)).toMatchObject({
      decided: 2,
      invited: 2,
      hits: 1,
      traps: 1,
      minutes: 9.5,
    });
  });
});
