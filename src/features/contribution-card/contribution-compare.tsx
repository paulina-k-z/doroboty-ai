import type { ReactNode } from "react";
import { Link, useSearchParams } from "react-router";
import { BackLink } from "@/components/back-link";
import { buttonVariants } from "@/components/ui/button";
import {
  currentPerson,
  stageLabels as processLabels,
  type Application,
} from "@/features/prototype/model";
import { Empty } from "@/features/prototype/shell";
import { usePrototype } from "@/features/prototype/store";
import { EvaluationLabel } from "./components";
import { materialLabels, roleLabels, stageLabels } from "./model";

export const MAX_COMPARE = 5;

/** Applications with a card that can be compared: same company, same offer as the first id. */
export function comparable(applications: Application[], ids: string[]) {
  const picked = ids
    .map((id) => applications.find((a) => a.id === id && a.contribution))
    .filter((a): a is Application => Boolean(a));
  const jobId = picked[0]?.jobId;
  return picked.filter((a) => a.jobId === jobId).slice(0, MAX_COMPARE);
}

/** Comparison table for real applications with a contribution card (employer). */
export function ContributionComparePage() {
  const { state } = usePrototype();
  const person = currentPerson(state)!;
  const [params] = useSearchParams();
  const own = state.applications.filter((a) => a.companyId === person.companyId);
  const apps = comparable(own, (params.get("ids") ?? "").split(","));
  const back = {
    pathname: "/app/kandydaci",
    search: `?wybrani=${apps.map((a) => a.id).join(",")}`,
  };
  if (apps.length < 2)
    return (
      <section className="screening-page">
        <BackLink to="/app/kandydaci">Wróć do kandydatów</BackLink>
        <Empty>
          <p className="mb-4">
            Zaznacz na liście od 2 do 5 kandydatów z kartą wkładu na tę samą ofertę.
          </p>
          <Link className={buttonVariants({ variant: "outline" })} to="/app/kandydaci">
            Wróć do listy
          </Link>
        </Empty>
      </section>
    );
  const criteria = apps[0].contribution!.criteria;
  const cell = (
    a: Application,
    render: (c: NonNullable<Application["contribution"]>) => ReactNode,
  ) => render(a.contribution!);
  const rows: { label: string; render: (a: Application) => ReactNode }[] = [
    { label: "Projekt", render: (a) => cell(a, (c) => c.project.title) },
    { label: "Etap projektu", render: (a) => cell(a, (c) => stageLabels[c.project.stage]) },
    { label: "Rola", render: (a) => cell(a, (c) => roleLabels[c.project.role]) },
    {
      label: "Rodzaj materiału",
      render: (a) => cell(a, (c) => materialLabels[c.project.material]),
    },
    ...criteria.map((criterion) => ({
      label: criterion.label,
      render: (a: Application) =>
        cell(a, (c) => {
          // Match by label: candidates of one offer may have answered different question versions.
          const own = c.criteria.find((x) => x.label === criterion.label);
          const e = own && c.evaluations[own.id];
          if (!own) return <span className="screening-meta">Brak w tej wersji pytań</span>;
          if (!e) return <span className="screening-meta">Ocena w toku</span>;
          return (
            <EvaluationLabel
              criterion={own}
              met={e.met}
              evidence={e.evidence}
              question={`Pytanie ${own.question + 1}: ${c.questions[own.question]}`}
              answer={c.answers[own.question]}
              candidateName={a.candidateName}
              compact
            />
          );
        }),
    })),
    { label: "Etap procesu", render: (a) => processLabels[a.stage] },
  ];
  return (
    <section className="screening-page">
      <BackLink to={back}>Wróć do kandydatów</BackLink>
      <header className="screening-header">
        <p className="screening-eyebrow">{apps[0].jobTitle}</p>
        <h1>Porównanie kandydatów</h1>
        <p>Kliknij etykietę, żeby zobaczyć, co napisał kandydat. Nie ma wyniku łącznego.</p>
      </header>
      <div
        className="screening-table-wrap"
        role="region"
        aria-label="Tabela porównania"
        tabIndex={0}
      >
        <table className="screening-table">
          <caption className="sr-only">Porównanie {apps.length} kandydatów</caption>
          <thead>
            <tr>
              <td />
              {apps.map((a) => (
                <th key={a.id} scope="col">
                  <Link to={`/app/kandydaci/${a.id}`}>{a.candidateName}</Link>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.label}>
                <th scope="row">{row.label}</th>
                {apps.map((a) => (
                  <td key={a.id}>{row.render(a)}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
