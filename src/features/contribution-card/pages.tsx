import { useEffect, useRef } from "react";
import { useParams, useSearchParams } from "react-router";
import { CheckCircle2 } from "lucide-react";
import { BackLink } from "@/components/back-link";
import { RecordSheet } from "@/components/record-sheet";
import { Button } from "@/components/ui/button";
import { MatchScore } from "@/features/prototype/match-score";
import { Empty, NotFound, Notice } from "@/features/prototype/shell";
import {
  criterionKeys,
  criterionShortLabels,
  screeningStatuses,
  statusLabels,
  viewFor,
  type ScreeningApplication,
  type ScreeningJob,
  type Session,
} from "./model";
import {
  applicationsFor,
  dataset,
  sessionActions,
  sessionPersistFailed,
  useSession,
} from "./store";
import {
  HighlightedAnswer,
  InterviewQuestion,
  LabelState,
  Legend,
  StatusControl,
  criterion,
} from "./components";
import { ProjectCard } from "./project-card";
import { ApplicationsBoard, CompareTable, dateFormat, type BoardRow } from "./board";

/** Prepared usability-test offers live inside "Moje oferty" → "Aplikacje". */
export const applicationsPath = (jobId: string) => `/app/oferty/${jobId}/aplikacje`;

function useJob() {
  const { jobId } = useParams();
  return dataset.jobs.find((j) => j.id === jobId);
}

function decidedCount(apps: ScreeningApplication[], session: Session) {
  return apps.filter((a) => session.statuses[a.id]).length;
}

function PersistWarning() {
  return sessionPersistFailed() ? (
    <Notice>
      Zapis w przeglądarce jest niedostępny. Statusy zostaną utracone po odświeżeniu strony.
    </Notice>
  ) : null;
}

const statusOptions = [
  { value: "none", label: "Bez statusu" },
  ...screeningStatuses.map((s) => ({ value: s, label: statusLabels[s] })),
];

/** Prepared application → shared row view model. */
export function preparedRow(a: ScreeningApplication, session: Session, card: boolean): BoardRow {
  const status = session.statuses[a.id]?.status;
  return {
    id: a.id,
    name: a.name,
    appliedAt: a.appliedAt,
    matchScore: a.matchScore,
    project: card
      ? {
          title: a.project.title,
          stage: a.project.stage,
          role: a.project.role,
          material: a.project.material,
        }
      : undefined,
    excerpt: card ? undefined : a.answer,
    statusKey: status ?? "none",
    statusLabel: status ? statusLabels[status] : "Bez statusu",
    criteria: card
      ? criterionKeys.map((k) => {
          const e = a.evaluations[k];
          const c = criterion(k);
          return {
            key: k,
            label: c.label,
            short: criterionShortLabels[k],
            checks: c.checks,
            interviewQuestion: c.interviewQuestion,
            question: `Pytanie ${e.question + 1}: ${dataset.questions[e.question]}`,
            answer: a.offerAnswers[e.question],
            evaluation: { met: e.met, evidence: e.evidence },
          };
        })
      : [],
  };
}

function ProgressBar({
  job,
  apps,
  session,
}: {
  job: ScreeningJob;
  apps: ScreeningApplication[];
  session: Session;
}) {
  const decided = decidedCount(apps, session);
  const finished = session.jobs[job.id]?.finishedAt;
  return (
    <div className="screening-progress">
      <p role="status">
        Status aplikacji ustawiony: <strong>{decided}</strong> z {apps.length}
      </p>
      {finished ? (
        <p className="screening-done">
          <CheckCircle2 aria-hidden="true" /> Przegląd zakończony
        </p>
      ) : (
        <Button
          size="sm"
          disabled={decided < apps.length}
          onClick={() => sessionActions.finish(job.id)}
          aria-describedby={decided < apps.length ? "screening-finish-hint" : undefined}
        >
          Zakończ przegląd
        </Button>
      )}
      {!finished && decided < apps.length && (
        <p id="screening-finish-hint" className="screening-hint">
          Status ustawisz w szczegółach aplikacji albo w tabeli porównania.
        </p>
      )}
    </div>
  );
}

/* ---------- Applications of a prepared offer ---------- */

export function ScreeningList() {
  const job = useJob();
  const session = useSession();
  useEffect(() => {
    if (job) sessionActions.start(job.id);
  }, [job]);
  if (!job) return <NotFound />;
  const apps = applicationsFor(job.id);
  const card = viewFor(session, job.id) === "card";
  const path = applicationsPath(job.id);
  return (
    <section className="screening-page">
      <BackLink to="/app/oferty">Wróć do ofert</BackLink>
      <header className="screening-header screening-header-task">
        <p className="screening-eyebrow">{job.team} · Aplikacje</p>
        <h1>{job.title}</h1>
        <p>Zadanie w roli: {job.task.toLocaleLowerCase("pl")}.</p>
      </header>
      <PersistWarning />
      <div className="screening-task-bar">
        <ProgressBar job={job} apps={apps} session={session} />
        {card && <Legend jobId={job.id} />}
      </div>
      <ApplicationsBoard
        card={card}
        rows={apps.map((a) => preparedRow(a, session, card))}
        statusOptions={statusOptions}
        detailTo={(row, listSearch) => ({
          pathname: `${path}/${row.id}`,
          search: listSearch ? `?powrot=${encodeURIComponent(listSearch)}` : "",
        })}
        compareTo={(ids, listSearch) => ({
          pathname: `${path}/porownanie`,
          search: `?ids=${ids.join(",")}&powrot=${encodeURIComponent(listSearch)}`,
        })}
        onUsage={(kind) => sessionActions.track(job.id, kind)}
      />
    </section>
  );
}

/* ---------- "Porównaj wkład" for a prepared offer ---------- */

export function ScreeningCompare() {
  const job = useJob();
  const session = useSession();
  const [params] = useSearchParams();
  if (!job) return <NotFound />;
  const back = params.get("powrot") ?? "";
  const path = applicationsPath(job.id);
  const listTo = { pathname: path, search: back ? `?${back}` : "" };
  const ids = (params.get("ids") ?? "").split(",");
  const card = viewFor(session, job.id) === "card";
  const apps = applicationsFor(job.id).filter((a) => ids.includes(a.id));
  if (apps.length < 2)
    return (
      <section className="screening-page">
        <BackLink to={listTo}>Wróć do aplikacji</BackLink>
        <Empty>
          <p>Zaznacz na liście co najmniej 2 osoby, żeby porównać ich wkład.</p>
        </Empty>
      </section>
    );
  return (
    <section className="screening-page">
      <BackLink to={listTo}>Wróć do aplikacji</BackLink>
      <header className="screening-header screening-header-task">
        <p className="screening-eyebrow">{job.title}</p>
        <h1>Porównaj wkład</h1>
        <p>Kliknij kryterium, żeby zobaczyć cytat. Status ustawisz w ostatnim wierszu.</p>
      </header>
      <div className="screening-task-bar">
        <ProgressBar job={job} apps={applicationsFor(job.id)} session={session} />
        {card && <Legend jobId={job.id} />}
      </div>
      <CompareTable
        rows={apps.map((a) => preparedRow(a, session, card))}
        detailTo={(row) => ({
          pathname: `${path}/${row.id}`,
          search: back ? `?powrot=${encodeURIComponent(back)}` : "",
        })}
        renderStatus={(row) => (
          <StatusControl
            application={{ id: row.id, name: row.name }}
            status={session.statuses[row.id]?.status}
          />
        )}
        onUsage={(kind) => sessionActions.track(job.id, kind)}
      />
    </section>
  );
}

/* ---------- Application details: data first, then tabs ---------- */

export function ScreeningDetail() {
  const job = useJob();
  const { applicationId } = useParams();
  const session = useSession();
  const [params] = useSearchParams();
  const application = job && applicationsFor(job.id).find((a) => a.id === applicationId);
  const tracked = useRef("");
  useEffect(() => {
    // Guard keeps StrictMode's double effect from counting one visit twice.
    if (!job || !application || tracked.current === application.id) return;
    tracked.current = application.id;
    sessionActions.track(job.id, "details");
  }, [job, application]);
  if (!job || !application) return <NotFound />;
  const back = params.get("powrot") ?? "";
  const listTo = { pathname: applicationsPath(job.id), search: back ? `?${back}` : "" };
  const card = viewFor(session, job.id) === "card";
  const status = session.statuses[application.id]?.status;
  const cvSection = {
    value: "cv",
    label: "CV i portfolio",
    content: (
      <>
        <h3>Odpowiedź z aplikacji</h3>
        <p>{application.answer}</p>
        <h3>Portfolio</h3>
        <p>{application.portfolio}</p>
      </>
    ),
  };
  return (
    <section className="screening-page">
      <BackLink to={listTo}>Wróć do aplikacji</BackLink>
      <header className="screening-header screening-header-task">
        <p className="screening-eyebrow">{job.title}</p>
        <h1>{application.name}</h1>
        <div className="record-meta">
          <span>Aplikacja: {dateFormat.format(new Date(application.appliedAt))}</span>
          <span className="board-status" data-status={status ?? "none"}>
            {status ? statusLabels[status] : "Bez statusu"}
          </span>
          <MatchScore score={application.matchScore} />
        </div>
      </header>
      <div className="screening-detail">
        <RecordSheet
          label="Materiały kandydata"
          sections={
            card
              ? [
                  {
                    value: "project",
                    label: "Karta projektu",
                    content: <ProjectTab application={application} />,
                  },
                  cvSection,
                ]
              : [cvSection]
          }
        />
        <aside className="screening-detail-side" aria-label="Decyzja">
          <h2>Twoja decyzja</h2>
          <StatusControl application={application} status={status} />
          {card && <MissingQuestions application={application} />}
        </aside>
      </div>
    </section>
  );
}

function MissingQuestions({ application }: { application: ScreeningApplication }) {
  const missing = criterionKeys.filter((k) => !application.evaluations[k].met);
  if (!missing.length)
    return <p className="screening-hint">Odpowiedź spełnia wszystkie kryteria.</p>;
  return (
    <section className="screening-missing">
      <h3>Warto zapytać na rozmowie</h3>
      <ul>
        {missing.map((k) => (
          <li key={k}>
            <span className="screening-meta">{criterion(k).label}</span>
            <span>„{criterion(k).interviewQuestion}”</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** "Karta projektu": contribution criteria with quotes, offer answers and the project. */
function ProjectTab({ application }: { application: ScreeningApplication }) {
  return (
    <div className="contribution-record">
      <section aria-labelledby="project-criteria">
        <h3 id="project-criteria">Wkład w projekt: ocena AI według kryteriów</h3>
        <ul className="screening-criteria">
          {criterionKeys.map((k) => {
            const e = application.evaluations[k];
            return (
              <li key={k} data-met={e.met}>
                <div className="screening-criteria-head">
                  <h4>{criterion(k).label}</h4>
                  <LabelState met={e.met} />
                </div>
                {e.met ? (
                  <blockquote>„{e.evidence}”</blockquote>
                ) : (
                  <InterviewQuestion text={criterion(k).interviewQuestion} />
                )}
              </li>
            );
          })}
        </ul>
        <p className="screening-hint">
          AI ocenia znaczenie odpowiedzi, nie same słowa. Może się mylić — sprawdź cytat.
        </p>
      </section>
      <section aria-labelledby="project-answers">
        <h3 id="project-answers">Odpowiedzi na pytania do oferty</h3>
        {([0, 1] as const).map((q) => (
          <div key={q} className="screening-qa">
            <h4>
              {q + 1}. {dataset.questions[q]}
            </h4>
            <HighlightedAnswer application={application} question={q} />
          </div>
        ))}
      </section>
      <section aria-labelledby="project-card">
        <h3 id="project-card">Projekt</h3>
        <ProjectCard project={{ id: application.id, ...application.project }} headingLevel={4} />
      </section>
    </div>
  );
}
