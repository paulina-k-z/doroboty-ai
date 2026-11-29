import { Clock } from "lucide-react";
import { EvaluationLabel, InterviewQuestion, LabelState, MarkedText } from "./components";
import type { Contribution } from "./model";
import { ProjectCard } from "./project-card";

const pending = (
  <span className="screening-label-state">
    <Clock aria-hidden="true" />
    Ocena w toku
  </span>
);

/** Criterion labels for a submitted application (employer list). */
export function ContributionLabels({
  contribution,
  candidateName,
}: {
  contribution: Contribution;
  candidateName: string;
}) {
  return (
    <ul className="screening-labels" aria-label="Ocena AI według kryteriów">
      {contribution.criteria.map((c) => {
        const e = contribution.evaluations[c.id];
        return (
          <li key={c.id}>
            {e ? (
              <EvaluationLabel
                criterion={c}
                met={e.met}
                evidence={e.evidence}
                question={`Pytanie ${c.question + 1}: ${contribution.questions[c.question]}`}
                answer={contribution.answers[c.question]}
                candidateName={candidateName}
              />
            ) : (
              <span className="screening-label" data-pending="true">
                <span className="screening-label-name">{c.label}</span>
                {pending}
              </span>
            )}
          </li>
        );
      })}
    </ul>
  );
}

/** Contribution card content in the application record. Candidates never see criteria. */
export function ContributionSection({
  contribution,
  audience,
}: {
  contribution: Contribution;
  audience: "candidate" | "employer";
}) {
  const employer = audience === "employer";
  const missing = contribution.criteria.filter(
    (c) => contribution.evaluations[c.id]?.met === false,
  );
  return (
    <div className="contribution-record">
      {employer && (
        <section aria-labelledby="contribution-criteria">
          <h3 id="contribution-criteria">Ocena AI według kryteriów</h3>
          <ul className="screening-criteria">
            {contribution.criteria.map((c) => {
              const e = contribution.evaluations[c.id];
              return (
                <li key={c.id} data-met={e?.met}>
                  <div className="screening-criteria-head">
                    <h4>{c.label}</h4>
                    {e ? <LabelState met={e.met} /> : pending}
                  </div>
                  {e?.met && <blockquote>„{e.evidence}”</blockquote>}
                  {e && !e.met && <InterviewQuestion text={c.interviewQuestion} />}
                  {!e && <p className="screening-hint">{c.checks}.</p>}
                </li>
              );
            })}
          </ul>
          <p className="screening-hint">
            AI ocenia znaczenie odpowiedzi, nie same słowa. Może się mylić — sprawdź cytat.
          </p>
          {missing.length > 0 && (
            <div className="screening-missing">
              <h4>Warto zapytać na rozmowie</h4>
              <ul>
                {missing.map((c) => (
                  <li key={c.id}>„{c.interviewQuestion}”</li>
                ))}
              </ul>
            </div>
          )}
        </section>
      )}
      <section aria-labelledby="contribution-answers">
        <h3 id="contribution-answers">Odpowiedzi na pytania pracodawcy</h3>
        {contribution.questions.map((q, i) => (
          <div key={q} className="screening-qa">
            <h4>
              {i + 1}. {q}
            </h4>
            <MarkedText
              text={contribution.answers[i]}
              fragments={
                employer
                  ? contribution.criteria
                      .filter((c) => c.question === i && contribution.evaluations[c.id]?.met)
                      .map((c) => ({
                        key: c.id,
                        label: c.label,
                        evidence: contribution.evaluations[c.id].evidence,
                      }))
                  : []
              }
            />
          </div>
        ))}
      </section>
      <section aria-labelledby="contribution-project">
        <h3 id="contribution-project">Projekt do oceny</h3>
        <ProjectCard project={contribution.project} headingLevel={4} />
      </section>
    </div>
  );
}
