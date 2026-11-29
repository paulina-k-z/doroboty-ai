import { describe, expect, it } from "vitest";
import { initialState, transition, stateSchema, type State } from "./model";
const time = "2026-11-03T10:00:00.000Z";
function as(state: State, id: string) {
  return transition(state, { type: "select_person", id });
}
function submitted() {
  const s = as(initialState(), "candidate-anna");
  return transition(
    s,
    {
      type: "submit",
      jobId: s.jobs[0].id,
      notes: "Original notes",
      generated: "Generated copy",
      answer: "Approved application with sufficient context.",
      consent: true,
    },
    time,
    "application-anna",
  );
}
describe("coherent browser scenario", () => {
  it("requires approval and prevents duplicate applications", () => {
    const s = as(initialState(), "candidate-anna");
    const input = {
      type: "submit" as const,
      jobId: s.jobs[0].id,
      notes: "",
      generated: "",
      answer: "Approved application with sufficient context.",
      consent: false,
    };
    expect(() => transition(s, input, time)).toThrow("Zatwierdź");
    expect(() => transition(submitted(), { ...input, consent: true }, time)).toThrow("już wysłana");
    expect(s.applications).toHaveLength(1);
  });
  it("preserves approved sources while profile and notes evolve", () => {
    const s = submitted();
    const app = s.applications.at(-1)!;
    const changed = transition(s, {
      type: "profile",
      value: {
        name: "Updated Name",
        headline: "Updated Headline",
        bio: "Changed",
        location: "Wrocław",
      },
    });
    expect(changed.applications.at(-1)).toEqual(app);
    expect(app.candidateName).toBe("Anna Kowalska");
    expect(app.sourceNotes).toBe("Original notes");
    expect(app.generatedAnswer).toBe("Generated copy");
  });
  it("supports employer review through conversation and continuation without skipping stages", () => {
    let s = as(submitted(), "employer-brightlabs");
    expect(() =>
      transition(
        s,
        { type: "stage", applicationId: "application-anna", stage: "continued", note: "" },
        time,
      ),
    ).toThrow();
    for (const stage of [
      "reviewed",
      "interview_invited",
      "first_conversation_held",
      "continued",
      "hired",
    ] as const)
      s = transition(
        s,
        { type: "stage", applicationId: "application-anna", stage, note: "Employer note" },
        time,
      );
    expect(s.applications.at(-1)?.stage).toBe("hired");
    expect(s.applications.at(-1)?.events).toHaveLength(6);
  });
  it("rejects another employer’s stage writes and another candidate’s withdrawal", () => {
    expect(() =>
      transition(
        as(submitted(), "employer-northstar"),
        { type: "stage", applicationId: "application-anna", stage: "reviewed", note: "" },
        time,
      ),
    ).toThrow();
    expect(() =>
      transition(
        as(submitted(), "candidate-marek"),
        { type: "withdraw", applicationId: "application-anna" },
        time,
      ),
    ).toThrow();
  });
  it("makes withdrawal terminal and keeps drafts and saved jobs person-specific", () => {
    let s = submitted();
    s = transition(s, { type: "withdraw", applicationId: "application-anna" }, time);
    expect(() =>
      transition(
        as(s, "employer-brightlabs"),
        { type: "stage", applicationId: "application-anna", stage: "reviewed", note: "" },
        time,
      ),
    ).toThrow();
    s = transition(s, {
      type: "draft",
      jobId: s.jobs[1].id,
      notes: "Notes",
      generated: "Output",
      answer: "Edited",
    });
    s = transition(s, { type: "toggle_saved", jobId: s.jobs[1].id });
    expect(s.drafts[0].candidateId).toBe("candidate-anna");
    expect(s.saved[0].candidateId).toBe("candidate-anna");
  });
  it("validates broken references, duplicate submissions and invalid histories on import", () => {
    const s = submitted();
    s.applications.push({ ...s.applications.at(-1)!, id: "another-id" });
    expect(stateSchema.safeParse(s).success).toBe(false);
    const broken = submitted();
    broken.applications.at(-1)!.events.push({ stage: "hired", at: time, note: "" });
    broken.applications.at(-1)!.stage = "hired";
    expect(stateSchema.safeParse(broken).success).toBe(false);
    const unknown = initialState();
    unknown.jobs[0].companyId = "missing";
    expect(stateSchema.safeParse(unknown).success).toBe(false);
  });
  it("only publishes own-company jobs and keeps submitted job snapshots unchanged", () => {
    const state = as(submitted(), "employer-brightlabs");
    const updated = { ...state.jobs[0], title: "Updated public role" };
    const result = transition(state, { type: "publish", job: updated });
    expect(result.jobs[0].title).toBe("Updated public role");
    expect(result.applications.at(-1)?.jobTitle).toBe("AI Product Manager");
    expect(() =>
      transition(as(state, "employer-northstar"), { type: "publish", job: updated }),
    ).toThrow();
    expect(() =>
      transition(state, { type: "publish", job: { ...updated, salaryMin: 500, salaryMax: 1 } }),
    ).toThrow();
  });
});

describe("contribution card flows", () => {
  const screenedJob = (s: State) => s.jobs.find((j) => j.screening)!;
  const answers = [
    "Sprawdzałam w rejestrze, ile zgłoszeń konsultanci zatwierdzili z podpowiedzią: 160 z 200.",
    "Zmieniłam krok przypisywania kategorii; przed zmianą trwał 4 minuty, po zmianie 1,5 minuty.",
  ];
  function submittedWithCard() {
    const s = as(initialState(), "candidate-anna");
    const job = screenedJob(s);
    const projectId = s.people.find((p) => p.id === "candidate-anna")!.projects[0].id;
    return transition(
      s,
      {
        type: "submit",
        jobId: job.id,
        notes: "",
        generated: "",
        answer: "Approved application with sufficient context.",
        consent: true,
        projectId,
        offerAnswers: answers,
      },
      time,
      "application-card",
    );
  }
  it("saves profile projects with at most two categories", () => {
    const s = as(initialState(), "candidate-marek");
    const project = {
      id: "projekt-marek",
      title: "Asystent ofert B2B",
      categories: ["apply", "lead"] as ("apply" | "lead" | "build")[],
      stage: "pilot" as const,
      role: "led" as const,
      material: "usage" as const,
      ownWork: "Sam przygotowałem szablony ofert.",
      withOthers: "Integrację zrobił zespół IT.",
      aiUse: "Model proponował pierwszą wersję oferty.",
    };
    const saved = transition(s, { type: "project_save", project });
    expect(
      saved.people.find((p) => p.id === "candidate-marek")!.projects.map((p) => p.id),
    ).toContain("projekt-marek");
    expect(() =>
      transition(s, {
        type: "project_save",
        project: { ...project, categories: ["apply", "lead", "build"] },
      }),
    ).toThrow();
  });
  it("requires a project and offer answers when the job has questions", () => {
    const s = as(initialState(), "candidate-anna");
    const base = {
      type: "submit" as const,
      jobId: screenedJob(s).id,
      notes: "",
      generated: "",
      answer: "Approved application with sufficient context.",
      consent: true,
    };
    expect(() => transition(s, base, time)).toThrow("Wybierz projekt");
    const projectId = s.people.find((p) => p.id === "candidate-anna")!.projects[0].id;
    expect(() => transition(s, { ...base, projectId, offerAnswers: ["za krótko"] }, time)).toThrow(
      "Odpowiedz na pytania",
    );
  });
  it("snapshots the card and keeps it when the profile project changes", () => {
    let s = submittedWithCard();
    const app = s.applications.find((a) => a.id === "application-card")!;
    expect(app.contribution?.answers).toEqual(answers);
    expect(app.contribution?.criteria).toHaveLength(5);
    const original = app.contribution!.project.title;
    s = transition(s, { type: "project_delete", id: app.contribution!.project.id });
    expect(
      s.applications.find((a) => a.id === "application-card")!.contribution!.project.title,
    ).toBe(original);
  });
  it("lets only the operator set labels with an exact answer fragment", () => {
    const s = submittedWithCard();
    const evaluate = {
      type: "evaluate" as const,
      applicationId: "application-card",
      criterionId: "usage-check",
      met: true,
      evidence: "160 z 200",
    };
    expect(() => transition(s, evaluate)).toThrow("prowadzący");
    const operator = as(s, "operator");
    expect(() => transition(operator, { ...evaluate, evidence: "nie ma w odpowiedzi" })).toThrow(
      "fragment",
    );
    const done = transition(operator, evaluate);
    const card = done.applications.find((a) => a.id === "application-card")!.contribution!;
    expect(card.evaluations["usage-check"]).toEqual({ met: true, evidence: "160 z 200" });
    const cleared = transition(done, { ...evaluate, met: null });
    expect(
      cleared.applications.find((a) => a.id === "application-card")!.contribution!.evaluations,
    ).toEqual({});
  });
  it("accepts saves made before projects and offer questions existed", () => {
    const legacy = structuredClone(initialState()) as unknown as {
      people: Record<string, unknown>[];
      jobs: Record<string, unknown>[];
    };
    for (const p of legacy.people) delete p.projects;
    for (const j of legacy.jobs) delete j.screening;
    const parsed = stateSchema.parse(legacy);
    expect(parsed.people.every((p) => p.projects.length === 0)).toBe(true);
  });
});
