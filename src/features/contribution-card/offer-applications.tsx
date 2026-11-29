import { Link, useParams, useSearchParams } from "react-router";
import { BackLink } from "@/components/back-link";
import { buttonVariants } from "@/components/ui/button";
import { EmployerJobEditor } from "@/features/prototype/employer";
import { Empty, NotFound } from "@/features/prototype/shell";
import { currentPerson, stageLabels, stages, type Application } from "@/features/prototype/model";
import { usePrototype } from "@/features/prototype/store";
import { RecruitingApplication } from "@/features/prototype/recruiting-application";
import { ApplicationsBoard, CompareTable, shortLabel, type BoardRow } from "./board";
import { applicationsPath, ScreeningCompare, ScreeningDetail, ScreeningList } from "./pages";
import { viewFor } from "./model";
import { applicationsFor, dataset, useSession } from "./store";

const isPrepared = (jobId?: string) => dataset.jobs.some((j) => j.id === jobId);

/** Real application → shared row view model (labels set by the facilitator, Wizard of Oz). */
export function realRow(a: Application): BoardRow {
  const c = a.contribution;
  return {
    id: a.id,
    name: a.candidateName,
    appliedAt: a.events[0]?.at ?? "",
    matchScore: a.score,
    project: c
      ? {
          title: c.project.title,
          stage: c.project.stage,
          role: c.project.role,
          material: c.project.material,
        }
      : undefined,
    excerpt: c ? undefined : a.answer,
    statusKey: a.stage,
    statusLabel: stageLabels[a.stage],
    criteria:
      c?.criteria.map((x) => ({
        key: x.id,
        label: x.label,
        short: shortLabel(x.label),
        checks: x.checks,
        interviewQuestion: x.interviewQuestion,
        question: `Pytanie ${x.question + 1}: ${c.questions[x.question]}`,
        answer: c.answers[x.question],
        evaluation: c.evaluations[x.id],
      })) ?? [],
  };
}

function useOwnJob() {
  const { jobId } = useParams();
  const { state } = usePrototype();
  const person = currentPerson(state)!;
  const job = state.jobs.find((j) => j.id === jobId && j.companyId === person.companyId);
  const apps = state.applications.filter((a) => a.jobId === job?.id);
  return { job, apps };
}

/** /app/oferty/:jobId/aplikacje — prepared test offer or own real offer. */
export function OfferApplicationsRoute() {
  const { jobId } = useParams();
  const { job, apps } = useOwnJob();
  if (isPrepared(jobId)) return <ScreeningList />;
  if (!job) return <NotFound />;
  const path = applicationsPath(job.id);
  const card = Boolean(job.screening) || apps.some((a) => a.contribution);
  const present = stages.filter((s) => apps.some((a) => a.stage === s));
  return (
    <section className="screening-page">
      <BackLink to="/app/oferty">Wróć do ofert</BackLink>
      <header className="screening-header screening-header-task">
        <p className="screening-eyebrow">Aplikacje</p>
        <h1>{job.title}</h1>
        {card && (
          <p>
            Kandydaci wskazali projekt i odpowiedzieli na pytania do oferty. Etykiety pojawiają się
            po ocenie odpowiedzi.
          </p>
        )}
      </header>
      {apps.length ? (
        <ApplicationsBoard
          card={card}
          rows={apps.map(realRow)}
          statusOptions={present.map((s) => ({ value: s, label: stageLabels[s] }))}
          detailTo={(row, listSearch) => ({
            pathname: `${path}/${row.id}`,
            search: listSearch ? `?powrot=${encodeURIComponent(listSearch)}` : "",
          })}
          compareTo={(ids, listSearch) => ({
            pathname: `${path}/porownanie`,
            search: `?ids=${ids.join(",")}&powrot=${encodeURIComponent(listSearch)}`,
          })}
        />
      ) : (
        <Empty>Na tę ofertę nie ma jeszcze aplikacji.</Empty>
      )}
    </section>
  );
}

export function OfferCompareRoute() {
  const { jobId } = useParams();
  const { job, apps } = useOwnJob();
  const [params] = useSearchParams();
  if (isPrepared(jobId)) return <ScreeningCompare />;
  if (!job) return <NotFound />;
  const back = params.get("powrot") ?? "";
  const path = applicationsPath(job.id);
  const listTo = { pathname: path, search: back ? `?${back}` : "" };
  const ids = (params.get("ids") ?? "").split(",");
  const picked = apps.filter((a) => ids.includes(a.id));
  return (
    <section className="screening-page">
      <BackLink to={listTo}>Wróć do aplikacji</BackLink>
      <header className="screening-header screening-header-task">
        <p className="screening-eyebrow">{job.title}</p>
        <h1>Porównaj wkład</h1>
        <p>
          Kliknij kryterium, żeby zobaczyć cytat. Etap procesu zmienisz w szczegółach aplikacji.
        </p>
      </header>
      {picked.length >= 2 ? (
        <CompareTable
          rows={picked.map(realRow)}
          detailTo={(row) => ({
            pathname: `${path}/${row.id}`,
            search: back ? `?powrot=${encodeURIComponent(back)}` : "",
          })}
          renderStatus={(row) => row.statusLabel}
        />
      ) : (
        <Empty>Zaznacz na liście co najmniej 2 osoby, żeby porównać ich wkład.</Empty>
      )}
    </section>
  );
}

export function OfferApplicationDetailRoute() {
  const { jobId, applicationId } = useParams();
  const { job, apps } = useOwnJob();
  const [params] = useSearchParams();
  if (isPrepared(jobId)) return <ScreeningDetail />;
  const application = apps.find((a) => a.id === applicationId);
  if (!job || !application) return <NotFound />;
  const back = params.get("powrot") ?? "";
  return (
    <RecruitingApplication
      key={application.id}
      application={application}
      backTo={{ pathname: applicationsPath(job.id), search: back ? `?${back}` : "" }}
      backLabel="Aplikacje"
    />
  );
}

/** /app/oferty/:id — read-only preview for a prepared test offer, otherwise the offer editor. */
export function OfferRoute() {
  const { id } = useParams();
  const job = dataset.jobs.find((j) => j.id === id);
  return job ? <PreparedOffer job={job} /> : <EmployerJobEditor />;
}

function PreparedOffer({ job }: { job: (typeof dataset.jobs)[number] }) {
  const session = useSession();
  const card = viewFor(session, job.id) === "card";
  const count = applicationsFor(job.id).length;
  return (
    <section className="screening-page">
      <BackLink to="/app/oferty">Wróć do ofert</BackLink>
      <header className="screening-header screening-header-task">
        <p className="screening-eyebrow">Oferta · {job.team}</p>
        <h1>{job.title}</h1>
        <p>{job.summary}</p>
        <Link className={buttonVariants()} to={applicationsPath(job.id)}>
          Aplikacje ({count})
        </Link>
      </header>
      <div className="prototype-panel prepared-offer">
        <h2 className="screening-dialog-question">Zadanie na start</h2>
        <p>{job.task}</p>
        {card ? (
          <>
            <h2 className="screening-dialog-question">Pytania do kandydatów</h2>
            <ol className="screening-legend-questions">
              {dataset.questions.map((q) => (
                <li key={q}>„{q}”</li>
              ))}
            </ol>
            <h2 className="screening-dialog-question">Kryteria odpowiedzi</h2>
            <dl className="screening-legend">
              {dataset.criteria.map((c) => (
                <div key={c.key}>
                  <dt>{c.label}</dt>
                  <dd>{c.checks}.</dd>
                </div>
              ))}
            </dl>
          </>
        ) : (
          <p className="screening-hint">
            Ta oferta nie ma pytań do kandydatów ani kryteriów odpowiedzi.
          </p>
        )}
      </div>
    </section>
  );
}
