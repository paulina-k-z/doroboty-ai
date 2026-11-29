import type { ReactNode } from "react";
import { Check, Info, MessageCircleQuestion, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  criterionKeys,
  screeningStatuses,
  statusLabels,
  type Criterion,
  type CriterionKey,
  type ScreeningApplication,
  type ScreeningStatus,
} from "./model";
import { dataset, sessionActions } from "./store";
import { FactsList } from "./project-card";

export const dateFormat = new Intl.DateTimeFormat("pl-PL", { day: "numeric", month: "short" });

export function criterion(key: CriterionKey): Criterion {
  return dataset.criteria.find((c) => c.key === key)!;
}

function DialogHeading({ children, closeLabel }: { children: ReactNode; closeLabel: string }) {
  return (
    <div className="pp-dialog-heading">
      <DialogTitle render={<h2 />}>{children}</DialogTitle>
      <DialogClose render={<Button variant="outline" size="icon-sm" aria-label={closeLabel} />}>
        <X aria-hidden="true" />
      </DialogClose>
    </div>
  );
}

/** Text with exact evidence fragments marked. Overlapping fragments keep the first one. */
export function MarkedText({
  text,
  fragments,
}: {
  text: string;
  fragments: { key: string; label: string; evidence: string }[];
}) {
  const ranges = fragments
    .map((f) => {
      const start = f.evidence ? text.indexOf(f.evidence) : -1;
      return { ...f, start, end: start + f.evidence.length };
    })
    .filter((r) => r.start >= 0)
    .sort((a, b) => a.start - b.start);
  const parts: ReactNode[] = [];
  let cursor = 0;
  for (const r of ranges) {
    if (r.start < cursor) continue;
    parts.push(text.slice(cursor, r.start));
    parts.push(
      <mark key={r.key} className="screening-mark" title={r.label}>
        {text.slice(r.start, r.end)}
      </mark>,
    );
    cursor = r.end;
  }
  parts.push(text.slice(cursor));
  return <p className="screening-answer">{parts}</p>;
}

/** Answer text with the evidence fragments of met criteria marked (prepared dataset). */
export function HighlightedAnswer({
  application,
  question,
  focus,
}: {
  application: ScreeningApplication;
  question: 0 | 1;
  focus?: CriterionKey;
}) {
  return (
    <MarkedText
      text={application.offerAnswers[question]}
      fragments={criterionKeys
        .filter((k) => {
          const e = application.evaluations[k];
          return e.met && e.question === question && (!focus || k === focus);
        })
        .map((k) => ({
          key: k,
          label: criterion(k).label,
          evidence: application.evaluations[k].evidence,
        }))}
    />
  );
}

/** Met = ink-filled circle with ✓, unmet = outlined circle with × (no extra colour role). */
export function StateIcon({ met }: { met: boolean }) {
  return (
    <span className="screening-state-icon" data-met={met} aria-hidden="true">
      {met ? <Check /> : "?"}
    </span>
  );
}

export function LabelState({ met }: { met: boolean }) {
  return (
    <span className="screening-label-state">
      <StateIcon met={met} />
      {met ? "Jest konkret" : "Brak w odpowiedzi"}
    </span>
  );
}

type LabelCriterion = { label: string; checks: string; interviewQuestion: string };

/** Criterion label; opens what the candidate actually wrote and, if unmet, the interview question. */
export function EvaluationLabel({
  criterion: c,
  met,
  evidence,
  question,
  answer,
  candidateName,
  compact = false,
  tileAction,
  onOpen,
}: {
  criterion: LabelCriterion;
  met: boolean;
  evidence: string;
  question: string;
  answer: string;
  candidateName: string;
  compact?: boolean;
  /** Evidence tile in the applications list: state icon, criterion and the next action. */
  tileAction?: string;
  onOpen?: (met: boolean) => void;
}) {
  const state = met ? "spełnia" : "nie spełnia";
  return (
    <Dialog onOpenChange={(open) => open && onOpen?.(met)}>
      <DialogTrigger
        render={
          <button
            type="button"
            className={tileAction ? "evidence-tile" : "screening-label"}
            data-met={met}
            aria-label={`${c.label}: ${state}. Pokaż, co napisał(a) ${candidateName}`}
          />
        }
      >
        {tileAction ? (
          <>
            <StateIcon met={met} />
            <span className="evidence-text">
              <span className="evidence-label">{c.label}</span>
              <span className="evidence-action">{tileAction}</span>
            </span>
          </>
        ) : (
          <>
            {!compact && <span className="screening-label-name">{c.label}</span>}
            <LabelState met={met} />
          </>
        )}
      </DialogTrigger>
      <DialogContent className="pp-dialog screening-dialog" showCloseButton={false}>
        <DialogHeading closeLabel="Zamknij podgląd">
          {c.label} · {candidateName}
        </DialogHeading>
        <div className="screening-dialog-body">
          <p className="screening-dialog-verdict" data-met={met}>
            <span className="screening-ai-tag">Ocena AI</span>
            <LabelState met={met} />
          </p>
          <DialogDescription>{c.checks}.</DialogDescription>
          <section aria-label="Odpowiedź kandydata">
            <h3 className="screening-dialog-question">{question}</h3>
            <MarkedText
              text={answer}
              fragments={met ? [{ key: "evidence", label: c.label, evidence }] : []}
            />
          </section>
          {!met && <InterviewQuestion text={c.interviewQuestion} />}
          <p className="screening-hint">
            AI ocenia znaczenie odpowiedzi, nie same słowa. Może się mylić — sprawdź cytat.
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
}

/** Prepared-dataset label used by the usability-test screens. */
export function CriterionLabel({
  application,
  criterionKey,
  compact = false,
}: {
  application: ScreeningApplication;
  criterionKey: CriterionKey;
  compact?: boolean;
}) {
  const e = application.evaluations[criterionKey];
  return (
    <EvaluationLabel
      criterion={criterion(criterionKey)}
      met={e.met}
      evidence={e.evidence}
      question={`Pytanie ${e.question + 1}: ${dataset.questions[e.question]}`}
      answer={application.offerAnswers[e.question]}
      candidateName={application.name}
      compact={compact}
      onOpen={(met) => {
        sessionActions.track(application.jobId, "preview");
        if (!met) sessionActions.track(application.jobId, "interviewQuestion");
      }}
    />
  );
}

export function InterviewQuestion({ text }: { text: string }) {
  return (
    <p className="screening-interview">
      <MessageCircleQuestion aria-hidden="true" />
      <span>
        <strong>Zapytaj na rozmowie:</strong> „{text}”
      </span>
    </p>
  );
}

export function CriteriaLabels({ application }: { application: ScreeningApplication }) {
  return (
    <ul className="screening-labels" aria-label="Ocena AI według kryteriów">
      {criterionKeys.map((k) => (
        <li key={k}>
          <CriterionLabel application={application} criterionKey={k} />
        </li>
      ))}
    </ul>
  );
}

/** One segmented control: Do rozmowy | Może | Odrzuć (aria-pressed toggles). */
export function StatusControl({
  application,
  status,
}: {
  application: Pick<ScreeningApplication, "id" | "name">;
  status?: ScreeningStatus;
}) {
  return (
    <div className="screening-status" role="group" aria-label={`Status: ${application.name}`}>
      {screeningStatuses.map((s) => (
        <button
          key={s}
          type="button"
          aria-pressed={status === s}
          data-status={s}
          className="screening-segment"
          onClick={() => sessionActions.setStatus(application.id, s)}
        >
          {statusLabels[s]}
        </button>
      ))}
    </div>
  );
}

export function ProjectFacts({ application }: { application: ScreeningApplication }) {
  return <FactsList project={application.project} />;
}

export function Legend({ jobId }: { jobId: string }) {
  return (
    <Dialog
      onOpenChange={(open) => {
        if (open) sessionActions.track(jobId, "legend");
      }}
    >
      <DialogTrigger render={<Button variant="outline" size="sm" />}>
        <Info aria-hidden="true" />
        Pytania i kryteria
      </DialogTrigger>
      <DialogContent className="pp-dialog screening-dialog" showCloseButton={false}>
        <DialogHeading closeLabel="Zamknij pytania i kryteria">Pytania i kryteria</DialogHeading>
        <div className="screening-dialog-body">
          <DialogDescription>
            Osoba techniczna przygotowała pytania do tej oferty i kryteria odpowiedzi. AI sprawdza,
            czy odpowiedź kandydata spełnia każde kryterium, i pokazuje etykietę. Kliknij etykietę,
            żeby zobaczyć, co dokładnie napisał kandydat.
          </DialogDescription>
          <h3 className="screening-dialog-question">Pytania do kandydatów</h3>
          <ol className="screening-legend-questions">
            {dataset.questions.map((q) => (
              <li key={q}>„{q}”</li>
            ))}
          </ol>
          <h3 className="screening-dialog-question">Kryteria odpowiedzi</h3>
          <dl className="screening-legend">
            {dataset.criteria.map((c) => (
              <div key={c.key}>
                <dt>{c.label}</dt>
                <dd>{c.checks}.</dd>
                <dd className="screening-legend-question">Gdy brakuje: „{c.interviewQuestion}”</dd>
              </div>
            ))}
          </dl>
          <p className="screening-hint">
            Nie ma wyniku łącznego. Etykiety pomagają znaleźć konkret, ale decyzja należy do Ciebie.
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
}
