import { useState } from "react";
import { Link, useParams } from "react-router";
import { BackLink } from "@/components/back-link";
import { Button, buttonVariants } from "@/components/ui/button";
import { FormSelect } from "@/components/ui/form-select";
import { NotFound } from "@/features/prototype/shell";
import { usePrototype } from "@/features/prototype/store";
import { LabelState, MarkedText } from "./components";
import { ProjectCard } from "./project-card";

/** Exact sentence fragments of an answer, used as selectable evidence. */
export function sentences(text: string) {
  return (text.match(/[^.!?]+[.!?]*/g) ?? []).map((x) => x.trim()).filter((x) => x.length > 0);
}

/** Facilitator list of submitted applications that carry a contribution card. */
export function EvaluationQueue() {
  const { state } = usePrototype();
  const apps = state.applications.filter((a) => a.contribution);
  return (
    <section className="prototype-panel prototype-form" aria-labelledby="evaluation-queue">
      <h2 id="evaluation-queue">Ocena nowych aplikacji</h2>
      <p>
        Aplikacje wysłane przez formularz z kartą wkładu. Zaznacz przy każdym kryterium „spełnia”
        albo „nie spełnia” i wskaż fragment odpowiedzi. Rekruter zobaczy to jako ocenę AI.
      </p>
      {apps.length ? (
        <ul className="contribution-queue">
          {apps.map((a) => {
            const c = a.contribution!;
            const done = c.criteria.filter((x) => c.evaluations[x.id]).length;
            return (
              <li key={a.id}>
                <span>
                  <strong>{a.candidateName}</strong> · {a.jobTitle}
                  <span className="screening-meta">
                    {" "}
                    · ocenione {done} z {c.criteria.length}
                  </span>
                </span>
                <Link
                  className={buttonVariants({ variant: "outline", size: "sm" })}
                  to={`/app/case/ocena/${a.id}`}
                >
                  Oceń: {a.candidateName}
                </Link>
              </li>
            );
          })}
        </ul>
      ) : (
        <p>Nie ma jeszcze aplikacji z kartą wkładu.</p>
      )}
    </section>
  );
}

export function EvaluationPage() {
  const { applicationId } = useParams();
  const { state, run } = usePrototype();
  const application = state.applications.find((a) => a.id === applicationId);
  const [choice, setChoice] = useState<Record<string, string>>({});
  const [message, setMessage] = useState("");
  const contribution = application?.contribution;
  if (!application || !contribution) return <NotFound />;

  return (
    <section className="screening-page">
      <BackLink to="/app/case/karta-wkladu">Wróć do testu karty wkładu</BackLink>
      <header className="screening-header">
        <p className="screening-eyebrow">{application.jobTitle}</p>
        <h1>Ocena: {application.candidateName}</h1>
        <p>
          Oceniaj znaczenie odpowiedzi, nie słowa. Przy „spełnia” wybierz fragment, który to
          pokazuje.
        </p>
      </header>
      <div className="screening-detail">
        <div className="record-sheet screening-sheet">
          {contribution.criteria.map((c) => {
            const current = contribution.evaluations[c.id];
            const options = sentences(contribution.answers[c.question]);
            const selected = choice[c.id] ?? current?.evidence ?? options[0] ?? "";
            const save = (met: boolean | null) => {
              if (
                run({
                  type: "evaluate",
                  applicationId: application.id,
                  criterionId: c.id,
                  met,
                  evidence: met ? selected : "",
                })
              )
                setMessage(
                  met === null
                    ? `Usunięto ocenę: ${c.label}.`
                    : `Zapisano: ${c.label} — ${met ? "spełnia" : "nie spełnia"}.`,
                );
            };
            return (
              <section key={c.id} aria-labelledby={`criterion-${c.id}`}>
                <div className="screening-criteria-head">
                  <h2 id={`criterion-${c.id}`}>{c.label}</h2>
                  {current ? (
                    <LabelState met={current.met} />
                  ) : (
                    <span className="screening-meta">Bez oceny</span>
                  )}
                </div>
                <p className="screening-hint">{c.checks}.</p>
                <h3>
                  Pytanie {c.question + 1}: {contribution.questions[c.question]}
                </h3>
                <MarkedText
                  text={contribution.answers[c.question]}
                  fragments={
                    current?.met ? [{ key: c.id, label: c.label, evidence: current.evidence }] : []
                  }
                />
                <label className="field">
                  <span>Fragment, który spełnia kryterium</span>
                  <FormSelect
                    ariaLabel={`Fragment dla kryterium: ${c.label}`}
                    value={selected}
                    options={options.map((x) => ({ value: x, label: x }))}
                    onValueChange={(v) => setChoice((prev) => ({ ...prev, [c.id]: v }))}
                  />
                </label>
                <div className="record-actions">
                  <Button
                    variant="outline"
                    size="sm"
                    aria-pressed={current?.met === true}
                    className="screening-toggle"
                    onClick={() => save(true)}
                  >
                    Spełnia
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    aria-pressed={current?.met === false}
                    className="screening-toggle"
                    onClick={() => save(false)}
                  >
                    Nie spełnia
                  </Button>
                  {current && (
                    <Button variant="ghost" size="sm" onClick={() => save(null)}>
                      Usuń ocenę
                    </Button>
                  )}
                </div>
              </section>
            );
          })}
        </div>
        <aside className="screening-detail-side" aria-label="Projekt kandydata">
          <h2>Projekt do oceny</h2>
          <ProjectCard project={contribution.project} headingLevel={3} />
        </aside>
      </div>
      <p role="status" className="sr-only">
        {message}
      </p>
    </section>
  );
}
