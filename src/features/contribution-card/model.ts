import { z } from "zod";

/*
 * Contribution card ("Karta wkładu") usability-test prototype.
 * Fixture data is synthetic and prepared in advance: the AI criterion labels are
 * not produced by a model at runtime. The hidden technical decision is only shown
 * to the facilitator (operator role).
 */

const id = z
  .string()
  .min(1)
  .max(100)
  .regex(/^[a-z0-9][a-z0-9-]*$/);
const line = z.string().trim().min(1).max(300);
const prose = z.string().trim().min(20).max(4000);

export const criterionKeys = [
  "own_action",
  "usage_check",
  "failure",
  "before_after",
  "own_decision",
] as const;
export type CriterionKey = (typeof criterionKeys)[number];

export const projectStages = ["concept", "demo", "pilot", "daily"] as const;
export const projectRoles = ["led", "cocreated", "supported"] as const;
export const materialKinds = ["usage", "demo"] as const;
export const projectCategories = ["build", "apply", "lead"] as const;
export const screeningStatuses = ["invite", "hold", "reject"] as const;
export type ProjectStage = (typeof projectStages)[number];
export type ProjectRole = (typeof projectRoles)[number];
export type MaterialKind = (typeof materialKinds)[number];
export type ScreeningStatus = (typeof screeningStatuses)[number];

/** Short column labels for the row list; full names stay in header tooltips and the legend. */
export const criterionShortLabels: Record<CriterionKey, string> = {
  own_action: "Własne",
  usage_check: "Użycie",
  failure: "Problem",
  before_after: "Przed/po",
  own_decision: "Decyzja",
};
export const stageLabels: Record<ProjectStage, string> = {
  concept: "Koncepcja",
  demo: "Demo",
  pilot: "Pilotaż",
  daily: "Używany na co dzień",
};
export const roleLabels: Record<ProjectRole, string> = {
  led: "Prowadziłem/am",
  cocreated: "Współtworzyłem/am",
  supported: "Wspierałem/am",
};
export const materialLabels: Record<MaterialKind, string> = {
  usage: "Pokazuje użycie",
  demo: "Demo lub koncepcja",
};
export const categoryLabels: Record<(typeof projectCategories)[number], string> = {
  build: "Build",
  apply: "Apply",
  lead: "Lead",
};
export const statusLabels: Record<ScreeningStatus, string> = {
  invite: "Do rozmowy",
  hold: "Może",
  reject: "Odrzuć",
};

const criterionSchema = z.object({
  key: z.enum(criterionKeys),
  label: line,
  checks: line,
  interviewQuestion: line,
});

const evaluationSchema = z.object({
  met: z.boolean(),
  /** Index of the offer question whose answer was evaluated (0 or 1). */
  question: z.union([z.literal(0), z.literal(1)]),
  /** Exact substring of that answer when met; empty when not met. */
  evidence: z.string().max(600),
});

const applicationSchema = z.object({
  id,
  jobId: id,
  name: line,
  appliedAt: z.iso.datetime(),
  matchScore: z.number().int().min(0).max(100),
  /** Today's view: free-text application answer and portfolio note. */
  answer: prose,
  portfolio: prose,
  project: z.object({
    title: line,
    categories: z.array(z.enum(projectCategories)).min(1).max(2),
    stage: z.enum(projectStages),
    role: z.enum(projectRoles),
    material: z.enum(materialKinds),
    ownWork: prose,
    withOthers: prose,
    aiUse: prose,
  }),
  /** Answers to the two offer questions, in question order. */
  offerAnswers: z.tuple([prose, prose]),
  evaluations: z.record(z.enum(criterionKeys), evaluationSchema),
  /** Hidden from the recruiter. */
  truth: z.object({
    technicalDecision: z.enum(["continue", "reject"]),
    kind: z.enum(["tech_pick", "generic", "trap", "other"]),
    sourceApplicationId: z.string().max(40),
  }),
});

const jobSchema = z.object({
  id,
  title: line,
  team: line,
  category: z.enum(projectCategories),
  task: line,
  summary: prose,
});

export const datasetSchema = z
  .object({
    questions: z.tuple([line, line]),
    criteria: z.array(criterionSchema).length(5),
    jobs: z.array(jobSchema).length(2),
    applications: z.array(applicationSchema).length(20),
  })
  .superRefine((d, ctx) => {
    const problem = (message: string) => ctx.addIssue({ code: "custom", message });
    if (d.criteria.map((c) => c.key).join() !== criterionKeys.join()) problem("Criteria order");
    if (new Set(d.applications.map((a) => a.id)).size !== d.applications.length)
      problem("Duplicate application id");
    for (const job of d.jobs) {
      const apps = d.applications.filter((a) => a.jobId === job.id);
      if (apps.length !== 10) problem(`Job ${job.id} needs 10 applications`);
      if (apps.filter((a) => a.truth.kind === "tech_pick").length !== 3)
        problem(`Job ${job.id} needs 3 technical picks`);
      if (apps.filter((a) => a.truth.kind === "trap").length !== 2)
        problem(`Job ${job.id} needs 2 traps`);
    }
    for (const a of d.applications) {
      if (!d.jobs.some((j) => j.id === a.jobId)) problem(`Unknown job for ${a.id}`);
      for (const key of criterionKeys) {
        const e = a.evaluations[key];
        if (!e) {
          problem(`${a.id} misses ${key}`);
          continue;
        }
        if (e.met && (!e.evidence || !a.offerAnswers[e.question].includes(e.evidence)))
          problem(`${a.id} ${key} evidence is not an exact answer substring`);
        if (!e.met && e.evidence) problem(`${a.id} ${key} has evidence but is not met`);
      }
    }
  });

export type Dataset = z.infer<typeof datasetSchema>;
export type ScreeningJob = Dataset["jobs"][number];
export type ScreeningApplication = Dataset["applications"][number];
export type Criterion = Dataset["criteria"][number];

/* ---------- Product flow schemas shared with the main scenario ---------- */

const projectText = z.string().trim().min(10).max(2000);

/** A project described once in the candidate profile. */
export const projectSchema = z.object({
  id,
  title: line,
  categories: z
    .array(z.enum(projectCategories))
    .min(1, "Wybierz co najmniej jedną kategorię.")
    .max(2, "Wybierz najwyżej dwie kategorie.")
    .refine((c) => new Set(c).size === c.length, "Kategorie nie mogą się powtarzać."),
  stage: z.enum(projectStages),
  role: z.enum(projectRoles),
  material: z.enum(materialKinds),
  ownWork: projectText,
  withOthers: projectText,
  aiUse: projectText,
});
export type Project = z.infer<typeof projectSchema>;

/** Criterion set by the technical person for one offer question. */
export const offerCriterionSchema = z.object({
  id,
  question: z.union([z.literal(0), z.literal(1)]),
  label: line,
  checks: line,
  interviewQuestion: line,
});
export type OfferCriterion = z.infer<typeof offerCriterionSchema>;

export const offerScreeningSchema = z
  .object({
    questions: z.array(line).min(1).max(2),
    criteria: z.array(offerCriterionSchema).min(1).max(10),
  })
  .superRefine((s, ctx) => {
    if (new Set(s.criteria.map((c) => c.id)).size !== s.criteria.length)
      ctx.addIssue({ code: "custom", message: "Duplicate criterion id" });
    if (s.criteria.some((c) => c.question >= s.questions.length))
      ctx.addIssue({ code: "custom", message: "Criterion points to a missing question" });
  });
export type OfferScreening = z.infer<typeof offerScreeningSchema>;

/** Snapshot stored with a submitted application; evaluations are added later (Wizard of Oz). */
export const contributionSchema = z
  .object({
    project: projectSchema,
    questions: z.array(line).min(1).max(2),
    answers: z.array(z.string().trim().min(20).max(4000)).min(1).max(2),
    criteria: z.array(offerCriterionSchema).max(10),
    evaluations: z
      .record(id, z.object({ met: z.boolean(), evidence: z.string().max(600) }))
      .default({}),
  })
  .superRefine((c, ctx) => {
    const problem = (message: string) => ctx.addIssue({ code: "custom", message });
    if (c.answers.length !== c.questions.length) problem("Answer count must match questions");
    for (const [key, e] of Object.entries(c.evaluations)) {
      const criterion = c.criteria.find((x) => x.id === key);
      if (!criterion) problem("Evaluation for unknown criterion");
      else if (e.met && (!e.evidence || !c.answers[criterion.question]?.includes(e.evidence)))
        problem("Evidence must be an exact answer fragment");
    }
  });
export type Contribution = z.infer<typeof contributionSchema>;

/** Offer questions and criteria from the plan, used as the seeded/default Apply set. */
export function defaultScreening(): OfferScreening {
  return {
    questions: [
      "Skąd wiesz, że ludzie z tego korzystają, a nie tylko mają dostęp?",
      "Który krok pracy zespołu zmieniłeś? Jak wyglądał przed zmianą i po niej?",
    ],
    criteria: [
      {
        id: "own-action",
        question: 0,
        label: "Własne działanie",
        checks: "Czy kandydat opisuje, co zrobił sam, a nie co zrobił zespół",
        interviewQuestion: "Co w tym było Twoje?",
      },
      {
        id: "usage-check",
        question: 0,
        label: "Sposób sprawdzenia użycia",
        checks: "Czy podaje, jak sprawdził użycie (dane, ankieta, rozmowy) i z jakim wynikiem",
        interviewQuestion: "Jak sprawdziłeś, że ludzie z tego korzystają?",
      },
      {
        id: "failure",
        question: 0,
        label: "Coś, co nie zadziałało",
        checks: "Czy opisuje konkretny problem i to, co z nim zrobił",
        interviewQuestion: "Co nie zadziałało i co z tym zrobiłeś?",
      },
      {
        id: "before-after",
        question: 1,
        label: "Zmiana przed i po",
        checks: "Czy opisuje stan przed i po zmianie, z mierzalną różnicą",
        interviewQuestion: "Jak to wyglądało przed zmianą i co się poprawiło?",
      },
      {
        id: "own-decision",
        question: 1,
        label: "Własna decyzja z alternatywą",
        checks: "Czy podaje decyzję podjętą samodzielnie i odrzuconą opcję",
        interviewQuestion: "Jaką decyzję podjąłeś sam i co jeszcze rozważałeś?",
      },
    ],
  };
}

/* ---------- Session state (browser-local, separate from the main scenario) ---------- */

export const viewKinds = ["today", "card"] as const;
export type ViewKind = (typeof viewKinds)[number];
export const usageKeys = [
  "legend",
  "filter",
  "sort",
  "compare",
  "preview",
  "interviewQuestion",
  "details",
] as const;
export type UsageKey = (typeof usageKeys)[number];

export const sessionSchema = z.object({
  version: z.literal(1),
  /** Job shown with the contribution card; the other job uses today's view. */
  cardJobId: id,
  /** Job the participant is asked to review first. */
  firstJobId: id,
  statuses: z.record(id, z.object({ status: z.enum(screeningStatuses), at: z.iso.datetime() })),
  jobs: z.record(
    id,
    z.object({
      startedAt: z.iso.datetime().optional(),
      finishedAt: z.iso.datetime().optional(),
      usage: z.partialRecord(z.enum(usageKeys), z.number().int().min(0).max(10000)),
    }),
  ),
});
export type Session = z.infer<typeof sessionSchema>;

export function initialSession(dataset: Pick<Dataset, "jobs">): Session {
  return {
    version: 1,
    cardJobId: dataset.jobs[1].id,
    firstJobId: dataset.jobs[0].id,
    statuses: {},
    jobs: {},
  };
}

export function viewFor(session: Session, jobId: string): ViewKind {
  return session.cardJobId === jobId ? "card" : "today";
}

/* ---------- Filtering and sorting (card view) ---------- */

export type CriterionFilter = "any" | "met" | "unmet";
export type StatusFilter = "any" | "none" | ScreeningStatus;
export interface Filters {
  stage: ProjectStage | "any";
  role: ProjectRole | "any";
  material: MaterialKind | "any";
  status: StatusFilter;
  criteria: Record<CriterionKey, CriterionFilter>;
}
export type SortKey = "date" | CriterionKey;

export const emptyFilters: Filters = {
  stage: "any",
  role: "any",
  material: "any",
  status: "any",
  criteria: {
    own_action: "any",
    usage_check: "any",
    failure: "any",
    before_after: "any",
    own_decision: "any",
  },
};

export function activeFilterCount(f: Filters) {
  return (
    [f.stage, f.role, f.material, f.status].filter((v) => v !== "any").length +
    criterionKeys.filter((k) => f.criteria[k] !== "any").length
  );
}

export function applyFilters(
  apps: ScreeningApplication[],
  filters: Filters,
  statuses: Session["statuses"],
) {
  return apps.filter((a) => {
    if (filters.stage !== "any" && a.project.stage !== filters.stage) return false;
    if (filters.role !== "any" && a.project.role !== filters.role) return false;
    if (filters.material !== "any" && a.project.material !== filters.material) return false;
    const status = statuses[a.id]?.status;
    if (filters.status === "none" && status) return false;
    if (filters.status !== "any" && filters.status !== "none" && status !== filters.status)
      return false;
    return criterionKeys.every((k) => {
      const want = filters.criteria[k];
      return want === "any" || a.evaluations[k].met === (want === "met");
    });
  });
}

/** Date sort is newest first. Criterion sort puts "met" first, then newest first; no totals. */
export function sortApplications(apps: ScreeningApplication[], sort: SortKey) {
  return [...apps].sort((a, b) => {
    if (sort !== "date") {
      const diff = Number(b.evaluations[sort].met) - Number(a.evaluations[sort].met);
      if (diff) return diff;
    }
    return b.appliedAt.localeCompare(a.appliedAt);
  });
}

/* ---------- Facilitator results ---------- */

export function jobResults(apps: ScreeningApplication[], session: Session) {
  const invited = apps.filter((a) => session.statuses[a.id]?.status === "invite");
  const record = session.jobs[apps[0]?.jobId ?? ""];
  const started = record?.startedAt ? Date.parse(record.startedAt) : NaN;
  const finished = record?.finishedAt ? Date.parse(record.finishedAt) : NaN;
  return {
    decided: apps.filter((a) => session.statuses[a.id]).length,
    total: apps.length,
    invited: invited.length,
    hits: invited.filter((a) => a.truth.kind === "tech_pick").length,
    traps: invited.filter((a) => a.truth.kind === "trap").length,
    minutes:
      Number.isFinite(started) && Number.isFinite(finished)
        ? Math.round(((finished - started) / 60000) * 10) / 10
        : null,
  };
}
