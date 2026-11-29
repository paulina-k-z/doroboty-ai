import { Link } from "react-router";
import { Plus } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { MIN_APPLICATION_ANSWER_LENGTH } from "@/features/prototype/model";
import {
  categoryLabels,
  materialLabels,
  stageLabels,
  type OfferScreening,
  type Project,
} from "./model";
import { ProjectCard } from "./project-card";
import { DictationButton } from "./dictation";

export function contributionProblem(
  screening: OfferScreening,
  projectId: string,
  answers: string[],
  projects: Project[],
): { field: string; message: string } | null {
  if (!projects.some((p) => p.id === projectId))
    return {
      field: "application-project",
      message: "Wybierz projekt, który pracodawca ma ocenić.",
    };
  const index = screening.questions.findIndex(
    (_, i) => (answers[i] ?? "").trim().length < MIN_APPLICATION_ANSWER_LENGTH,
  );
  if (index >= 0)
    return {
      field: `application-offer-answer-${index}`,
      message: `Odpowiedź jest za krótka. Wpisz co najmniej ${MIN_APPLICATION_ANSWER_LENGTH} znaków.`,
    };
  return null;
}

/** Project choice and offer questions on the application form (contribution card). */
export function ApplicationContributionFields({
  screening,
  projects,
  projectId,
  answers,
  attempted,
  disabled,
  onProject,
  onAnswer,
}: {
  screening: OfferScreening;
  projects: Project[];
  projectId: string;
  answers: string[];
  attempted: boolean;
  disabled: boolean;
  onProject: (id: string) => void;
  onAnswer: (index: number, value: string) => void;
}) {
  const projectInvalid = attempted && !projects.some((p) => p.id === projectId);
  const chosen = projects.find((p) => p.id === projectId);
  return (
    <>
      <section className="application-form-section" aria-labelledby="application-project-title">
        <h3 id="application-project-title">Projekt do oceny</h3>
        <p className="application-help">
          Wybierz z profilu projekt, który najlepiej pokazuje Twoją pracę przy tej ofercie.
        </p>
        {projects.length ? (
          <fieldset
            className="contribution-options"
            aria-describedby={projectInvalid ? "application-project-error" : undefined}
          >
            <legend className="sr-only">Projekt do oceny</legend>
            {projects.map((p, index) => (
              <label key={p.id} className="contribution-option" data-checked={p.id === projectId}>
                <input
                  type="radio"
                  name="application-project"
                  id={index === 0 ? "application-project" : undefined}
                  value={p.id}
                  checked={p.id === projectId}
                  disabled={disabled}
                  aria-invalid={projectInvalid || undefined}
                  onChange={() => onProject(p.id)}
                />
                <span>
                  <strong>{p.title}</strong>
                  <span className="screening-meta">
                    {p.categories.map((c) => categoryLabels[c]).join(" + ")} ·{" "}
                    {stageLabels[p.stage]} · {materialLabels[p.material]}
                  </span>
                </span>
              </label>
            ))}
          </fieldset>
        ) : (
          <p id="application-project" tabIndex={-1}>
            Nie masz jeszcze projektów w profilu.
          </p>
        )}
        {projectInvalid && (
          <p id="application-project-error" className="error-message" role="alert">
            Wybierz projekt, który pracodawca ma ocenić.
          </p>
        )}
        <Link
          className={buttonVariants({ variant: "outline", size: "sm" })}
          to="/app/profil/projekty/nowy"
        >
          <Plus aria-hidden="true" />
          Dodaj projekt w profilu
        </Link>
        <p className="application-help">Najpierw zapisz szkic, żeby nie stracić odpowiedzi.</p>
      </section>
      <section className="application-form-section" aria-labelledby="application-questions-title">
        <h3 id="application-questions-title">Pytania pracodawcy</h3>
        <p className="application-help">
          Odpowiedz na przykładzie wybranego projektu. Pisz konkretnie, co zrobiłaś lub zrobiłeś
          sam.
        </p>
        {screening.questions.map((question, index) => {
          const length = (answers[index] ?? "").trim().length;
          const invalid = attempted && length < MIN_APPLICATION_ANSWER_LENGTH;
          const hint = `application-offer-answer-${index}-help`;
          return (
            <div key={question} className="contribution-question">
              <label className="field">
                <span>
                  {index + 1}. {question}
                </span>
                <Textarea
                  id={`application-offer-answer-${index}`}
                  disabled={disabled}
                  rows={5}
                  maxLength={4000}
                  value={answers[index] ?? ""}
                  aria-invalid={invalid || undefined}
                  aria-describedby={hint}
                  onChange={(e) => onAnswer(index, e.target.value)}
                />
              </label>
              <DictationButton
                label={`pytanie ${index + 1}`}
                value={answers[index] ?? ""}
                disabled={disabled}
                onChange={(next) => onAnswer(index, next)}
              />
              <p
                id={hint}
                role={invalid ? "alert" : undefined}
                className={invalid ? "error-message" : "text-sm text-muted-foreground"}
              >
                {invalid
                  ? `Odpowiedź jest za krótka. Wpisz co najmniej ${MIN_APPLICATION_ANSWER_LENGTH} znaków (obecnie: ${length}).`
                  : `Minimum ${MIN_APPLICATION_ANSWER_LENGTH} znaków. Obecnie: ${length}.`}
              </p>
            </div>
          );
        })}
        <details className="application-description contribution-preview">
          <summary>Podgląd: tak zobaczy Cię rekruter</summary>
          <div className="contribution-preview-body">
            {chosen ? (
              <ProjectCard project={chosen} headingLevel={4} />
            ) : (
              <p>Wybierz projekt, żeby zobaczyć podgląd.</p>
            )}
            {screening.questions.map((q, i) => (
              <div key={q} className="screening-qa">
                <h4>
                  {i + 1}. {q}
                </h4>
                <p className="screening-answer">{answers[i]?.trim() || "—"}</p>
              </div>
            ))}
          </div>
        </details>
      </section>
    </>
  );
}
