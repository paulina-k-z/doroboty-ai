import { useState } from "react";
import { Link } from "react-router";
import { Download } from "lucide-react";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { Button } from "@/components/ui/button";
import { FormSelect } from "@/components/ui/form-select";
import { Field } from "@/features/prototype/workspace";
import { PageTitle } from "@/features/prototype/shell";
import { jobResults, statusLabels, usageKeys, viewFor, type UsageKey } from "./model";
import { EvaluationQueue } from "./evaluation";
import { applicationsFor, dataset, jobsInOrder, sessionActions, useSession } from "./store";

const usageLabels: Record<UsageKey, string> = {
  legend: "Legenda pytań i kryteriów",
  filter: "Filtr",
  sort: "Sortowanie po kryterium",
  compare: "Porównanie w tabeli",
  preview: "Podgląd przy etykiecie",
  interviewQuestion: "Pytanie na rozmowę (podgląd)",
  details: "Szczegóły aplikacji",
};
const kindLabels = {
  tech_pick: "Wybór osoby technicznej",
  trap: "Pułapka",
  generic: "Ogólnik",
  other: "Inny",
} as const;
const timeFormat = new Intl.DateTimeFormat("pl-PL", { timeStyle: "short" });

export function FacilitatorPage() {
  const session = useSession();
  const [confirm, setConfirm] = useState(false);
  const [message, setMessage] = useState("");
  const jobOptions = dataset.jobs.map((j) => ({ value: j.id, label: j.title }));

  function download() {
    const results = dataset.jobs.map((job) => ({
      job: job.title,
      view: viewFor(session, job.id),
      ...jobResults(applicationsFor(job.id), session),
    }));
    const blob = new Blob([JSON.stringify({ session, results }, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `karta-wkladu-sesja-${new Date().toISOString().slice(0, 16).replace(":", "")}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <>
      <PageTitle>Test karty wkładu</PageTitle>
      <div className="screening-facilitator">
        <section className="prototype-panel prototype-form">
          <h2>Przygotowanie sesji</h2>
          <p>
            Uczestnik loguje się jako Karolina Wiśniewska (BrightLabs) i otwiera „Moje oferty” →
            „Aplikacje” przy jednej z dwóch ofert badania. Jedna oferta pokazuje kartę wkładu, druga
            dzisiejszy widok. Zmieniaj ustawienia między uczestnikami, żeby zrównoważyć kolejność.
          </p>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Oferta z kartą wkładu">
              <FormSelect
                ariaLabel="Oferta z kartą wkładu"
                value={session.cardJobId}
                options={jobOptions}
                onValueChange={(v) => {
                  sessionActions.configure(v, session.firstJobId);
                  setMessage("Zapisano ustawienia sesji.");
                }}
              />
            </Field>
            <Field label="Oferta do przeglądu jako pierwsza">
              <FormSelect
                ariaLabel="Oferta do przeglądu jako pierwsza"
                value={session.firstJobId}
                options={jobOptions}
                onValueChange={(v) => {
                  sessionActions.configure(session.cardJobId, v);
                  setMessage("Zapisano ustawienia sesji.");
                }}
              />
            </Field>
          </div>
          <p>
            Kolejność dla uczestnika:{" "}
            {jobsInOrder(session)
              .map(
                (j, i) =>
                  `${i + 1}. ${viewFor(session, j.id) === "card" ? "widok z kartą" : "dzisiejszy widok"}`,
              )
              .join(", ")}
            .
          </p>
          <div className="flex flex-wrap gap-3">
            <Button variant="outline" onClick={download}>
              <Download aria-hidden="true" />
              Pobierz wynik (JSON)
            </Button>
            <Button variant="outline" onClick={() => setConfirm(true)}>
              Wyczyść sesję
            </Button>
            <Link className="self-center text-[var(--gui-link)] underline" to="/app/case">
              Materiały case study
            </Link>
          </div>
          <p role="status">{message}</p>
        </section>

        <EvaluationQueue />

        {jobsInOrder(session).map((job, index) => {
          const apps = applicationsFor(job.id);
          const r = jobResults(apps, session);
          const record = session.jobs[job.id];
          return (
            <section key={job.id} className="prototype-panel screening-results-panel">
              <h2>
                {index + 1}. {job.title}
              </h2>
              <p className="screening-meta">
                {viewFor(session, job.id) === "card" ? "Widok z kartą wkładu" : "Dzisiejszy widok"}
                {record?.startedAt && ` · start ${timeFormat.format(new Date(record.startedAt))}`}
                {record?.finishedAt &&
                  ` · koniec ${timeFormat.format(new Date(record.finishedAt))}`}
              </p>
              <dl className="screening-kpis">
                <div>
                  <dt>Status ustawiony</dt>
                  <dd>
                    {r.decided} z {r.total}
                  </dd>
                </div>
                <div>
                  <dt>Trafienia w „Do rozmowy”</dt>
                  <dd>{r.hits} z 3</dd>
                </div>
                <div>
                  <dt>Pułapki w „Do rozmowy”</dt>
                  <dd>{r.traps} z 2</dd>
                </div>
                <div>
                  <dt>Czas</dt>
                  <dd>{r.minutes === null ? "—" : `${r.minutes} min`}</dd>
                </div>
              </dl>
              <h3>Użyte funkcje</h3>
              <ul className="screening-usage">
                {usageKeys.map((k) => (
                  <li key={k}>
                    {usageLabels[k]}: <strong>{record?.usage[k] ?? 0}</strong>
                  </li>
                ))}
              </ul>
              <div
                className="screening-table-wrap"
                role="region"
                aria-label={`Decyzje: ${job.title}`}
                tabIndex={0}
              >
                <table className="screening-table">
                  <thead>
                    <tr>
                      <th scope="col">Kandydat</th>
                      <th scope="col">Status uczestnika</th>
                      <th scope="col">Decyzja osoby technicznej</th>
                      <th scope="col">Typ</th>
                    </tr>
                  </thead>
                  <tbody>
                    {apps.map((a) => {
                      const status = session.statuses[a.id]?.status;
                      return (
                        <tr key={a.id} data-kind={a.truth.kind}>
                          <th scope="row">{a.name}</th>
                          <td>{status ? statusLabels[status] : "—"}</td>
                          <td>
                            {a.truth.technicalDecision === "continue" ? "Dalej" : "Odrzucona"}
                          </td>
                          <td>{kindLabels[a.truth.kind]}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>
          );
        })}
      </div>
      <ConfirmDialog
        open={confirm}
        onOpenChange={setConfirm}
        title="Wyczyścić sesję?"
        description="Usuniemy statusy, czasy i liczniki użycia z tej przeglądarki. Ustawienia kolejności zostaną. Tej operacji nie można cofnąć — pobierz wynik, jeśli go potrzebujesz."
        label="Wyczyść sesję"
        pending={false}
        onConfirm={() => {
          sessionActions.reset();
          setConfirm(false);
          setMessage("Sesja wyczyszczona. Można zaczynać z kolejnym uczestnikiem.");
        }}
      />
    </>
  );
}
