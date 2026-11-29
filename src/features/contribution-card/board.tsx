import { useRef, type ReactNode } from "react";
import { Link, useSearchParams, type To } from "react-router";
import { ArrowRight, SearchX, Table2, X } from "lucide-react";
import { ResponsivePanel } from "@/components/responsive-panel";
import { Button, buttonVariants } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { FormSelect } from "@/components/ui/form-select";
import { MatchScore } from "@/features/prototype/match-score";
import { Field } from "@/features/prototype/workspace";
import { EvaluationLabel, StateIcon } from "./components";
import {
  materialKinds,
  materialLabels,
  projectRoles,
  projectStages,
  roleLabels,
  stageLabels,
  type MaterialKind,
  type ProjectRole,
  type ProjectStage,
} from "./model";

/* ---------- Row view model shared by prepared test offers and real applications ---------- */

export type BoardCriterion = {
  key: string;
  label: string;
  short: string;
  checks: string;
  interviewQuestion: string;
  question: string;
  answer: string;
  evaluation?: { met: boolean; evidence: string };
};
export type BoardRow = {
  id: string;
  name: string;
  appliedAt: string;
  matchScore: number;
  project?: { title: string; stage: ProjectStage; role: ProjectRole; material: MaterialKind };
  criteria: BoardCriterion[];
  statusKey: string;
  statusLabel: string;
  excerpt?: string;
};
export type BoardUsage = "filter" | "sort" | "compare" | "preview" | "interviewQuestion";

const shortByLabel: Record<string, string> = {
  "Własne działanie": "Własne",
  "Sposób sprawdzenia użycia": "Użycie",
  "Coś, co nie zadziałało": "Problem",
  "Zmiana przed i po": "Przed/po",
  "Własna decyzja z alternatywą": "Decyzja",
};
export function shortLabel(label: string) {
  return shortByLabel[label] ?? label.split(" ")[0];
}

export const dateFormat = new Intl.DateTimeFormat("pl-PL", { day: "numeric", month: "short" });

/** Evidence tile: ✓ quote available, ? missing (interview question), pending until labelled. */
export function EvidenceTile({
  criterion: c,
  candidateName,
  onUsage,
}: {
  criterion: BoardCriterion;
  candidateName: string;
  onUsage?: (kind: BoardUsage) => void;
}) {
  if (!c.evaluation)
    return (
      <div className="evidence-tile" data-pending="true">
        <span className="screening-state-icon" data-pending="true" aria-hidden="true">
          …
        </span>
        <span className="evidence-text">
          <span className="evidence-label">{c.label}</span>
          <span className="evidence-action">Ocena w toku</span>
        </span>
      </div>
    );
  return (
    <EvaluationLabel
      criterion={c}
      met={c.evaluation.met}
      evidence={c.evaluation.evidence}
      question={c.question}
      answer={c.answer}
      candidateName={candidateName}
      tileAction={c.evaluation.met ? "Zobacz cytat" : `Brak · zapytaj: „${c.interviewQuestion}”`}
      onOpen={(met) => {
        onUsage?.("preview");
        if (!met) onUsage?.("interviewQuestion");
      }}
    />
  );
}

export function EvidenceLegend() {
  return (
    <p className="evidence-legend">
      <span>
        <StateIcon met />
        <span className="legend-long">
          W odpowiedzi jest konkret — kliknij, żeby przeczytać cytat
        </span>
        <span className="legend-short">jest konkret (cytat)</span>
      </span>
      <span>
        <StateIcon met={false} />
        <span className="legend-long">
          Brak w odpowiedzi — kliknij, żeby zobaczyć pytanie na rozmowę
        </span>
        <span className="legend-short">brak (pytanie na rozmowę)</span>
      </span>
    </p>
  );
}

/* ---------- Filters, sort and selection in the hash URL ---------- */

type Filters = {
  stage: string;
  role: string;
  material: string;
  status: string;
  met: string[];
};

function readFilters(params: URLSearchParams, keys: string[], statuses: string[]): Filters {
  const pick = (value: string | null, allowed: readonly string[]) =>
    value && allowed.includes(value) ? value : "any";
  return {
    stage: pick(params.get("etap"), projectStages),
    role: pick(params.get("rola"), projectRoles),
    material: pick(params.get("material"), materialKinds),
    status: pick(params.get("status"), statuses),
    met: keys.filter((k) => params.get(`k-${k}`) === "met"),
  };
}

function applyFilters(rows: BoardRow[], f: Filters) {
  return rows.filter(
    (r) =>
      (f.stage === "any" || r.project?.stage === f.stage) &&
      (f.role === "any" || r.project?.role === f.role) &&
      (f.material === "any" || r.project?.material === f.material) &&
      (f.status === "any" || r.statusKey === f.status) &&
      f.met.every((k) => r.criteria.find((c) => c.key === k)?.evaluation?.met === true),
  );
}

function sortRows(rows: BoardRow[], sort: string) {
  const rank = (r: BoardRow) => {
    const e = r.criteria.find((c) => c.key === sort)?.evaluation;
    return e?.met === true ? 0 : e ? 2 : 1;
  };
  return [...rows].sort(
    (a, b) => (sort !== "date" ? rank(a) - rank(b) : 0) || b.appliedAt.localeCompare(a.appliedAt),
  );
}

/** Application list for one offer: rows with card facts, Match Score and criterion chips. */
export function ApplicationsBoard({
  rows,
  statusOptions,
  detailTo,
  compareTo,
  onUsage,
  card,
}: {
  rows: BoardRow[];
  statusOptions: { value: string; label: string }[];
  detailTo: (row: BoardRow, listSearch: string) => To;
  compareTo: (ids: string[], listSearch: string) => To;
  onUsage?: (kind: BoardUsage) => void;
  card: boolean;
}) {
  const [params, setParams] = useSearchParams();
  const countRef = useRef<HTMLHeadingElement>(null);
  const criteria = card
    ? [...new Map(rows.flatMap((r) => r.criteria).map((c) => [c.key, c])).values()]
    : [];
  const filters = readFilters(
    params,
    criteria.map((c) => c.key),
    statusOptions.map((s) => s.value),
  );
  const sortParam = params.get("sort") ?? "date";
  const sort = criteria.some((c) => c.key === sortParam) ? sortParam : "date";
  const visible = sortRows(applyFilters(rows, filters), sort);
  const selected = (params.get("wybrani") ?? "")
    .split(",")
    .filter((id) => rows.some((r) => r.id === id));
  const allVisibleSelected = visible.length > 0 && visible.every((r) => selected.includes(r.id));
  const someSelected = visible.some((r) => selected.includes(r.id));
  const listSearch = params.toString();

  function update(mutate: (next: URLSearchParams) => void, usage?: BoardUsage) {
    const next = new URLSearchParams(params);
    mutate(next);
    setParams(next, { replace: true });
    if (usage) onUsage?.(usage);
  }
  const set = (key: string, value: string, usage?: BoardUsage) =>
    update((n) => (value === "any" || value === "" ? n.delete(key) : n.set(key, value)), usage);
  const setSelection = (ids: string[]) => set("wybrani", ids.join(","));
  const focusCount = () => requestAnimationFrame(() => countRef.current?.focus());
  function clearFilters() {
    update((n) => {
      for (const key of [...n.keys()]) if (key !== "sort" && key !== "wybrani") n.delete(key);
    });
    focusCount();
  }

  const chips: { key: string; label: string }[] = [];
  if (filters.stage !== "any")
    chips.push({
      key: "etap",
      label: `Etap prezentowanego projektu: ${stageLabels[filters.stage as ProjectStage]}`,
    });
  if (filters.role !== "any")
    chips.push({ key: "rola", label: `Rola: ${roleLabels[filters.role as ProjectRole]}` });
  if (filters.material !== "any")
    chips.push({
      key: "material",
      label: `Materiał: ${materialLabels[filters.material as MaterialKind]}`,
    });
  if (filters.status !== "any")
    chips.push({
      key: "status",
      label: `Status aplikacji: ${statusOptions.find((s) => s.value === filters.status)?.label}`,
    });
  for (const k of filters.met)
    chips.push({ key: `k-${k}`, label: `Spełnia: ${criteria.find((c) => c.key === k)?.label}` });
  const active = chips.length;

  const any = { value: "any", label: "Wszystkie" };
  const filterFields = (
    <div className="screening-filters">
      <div className="screening-filter-selects">
        {card &&
          (
            [
              ["etap", "Etap prezentowanego projektu", filters.stage, stageLabels],
              ["rola", "Rola w projekcie", filters.role, roleLabels],
              ["material", "Rodzaj materiału", filters.material, materialLabels],
            ] as const
          ).map(([key, label, value, labels]) => (
            <Field key={key} label={label}>
              <FormSelect
                ariaLabel={label}
                value={value}
                options={[any, ...Object.entries(labels).map(([v, l]) => ({ value: v, label: l }))]}
                onValueChange={(v) => set(key, v, "filter")}
              />
            </Field>
          ))}
        <Field label="Status aplikacji">
          <FormSelect
            ariaLabel="Status aplikacji"
            value={filters.status}
            options={[any, ...statusOptions]}
            onValueChange={(v) => set("status", v, "filter")}
          />
        </Field>
      </div>
      {criteria.length > 0 && (
        <fieldset className="screening-criteria-toggles">
          <legend>Pokaż tylko tych, którzy spełniają kryteria w aplikacji</legend>
          <div>
            {criteria.map((c) => (
              <label key={c.key} className="contribution-check">
                <Checkbox
                  checked={filters.met.includes(c.key)}
                  onCheckedChange={(on) => set(`k-${c.key}`, on ? "met" : "any", "filter")}
                />
                <span>{c.label}</span>
              </label>
            ))}
          </div>
        </fieldset>
      )}
    </div>
  );

  return (
    <div className="screening-layout">
      <div className="screening-aside" role="region" aria-label="Filtry aplikacji">
        <ResponsivePanel
          title={active ? `Filtry (${active})` : "Filtry"}
          description="Zawęź listę aplikacji. Zmiany działają od razu."
          resultCount={visible.length}
          resultLabel={(n) => `Pokaż aplikacje: ${n}`}
        >
          {filterFields}
        </ResponsivePanel>
      </div>
      <div className="screening-main">
        <div className="screening-toolbar">
          <h2 className="screening-count" aria-live="polite" tabIndex={-1} ref={countRef}>
            Aplikacje: {visible.length} z {rows.length}
          </h2>
          <div className="board-toolbar-actions">
            {visible.length > 0 && (
              <label className="contribution-check">
                <Checkbox
                  checked={allVisibleSelected}
                  indeterminate={someSelected && !allVisibleSelected}
                  onCheckedChange={(on) =>
                    setSelection(
                      on
                        ? [...new Set([...selected, ...visible.map((r) => r.id)])]
                        : selected.filter((id) => !visible.some((r) => r.id === id)),
                    )
                  }
                />
                <span>Zaznacz wszystkich ({visible.length})</span>
              </label>
            )}
            {criteria.length > 0 && (
              <Field label="Sortuj">
                <FormSelect
                  ariaLabel="Sortuj"
                  value={sort}
                  options={[
                    { value: "date", label: "Data aplikacji (najnowsze)" },
                    ...criteria.map((c) => ({
                      value: c.key,
                      label: `${c.label}: najpierw spełnia`,
                    })),
                  ]}
                  onValueChange={(v) => set("sort", v === "date" ? "" : v, "sort")}
                />
              </Field>
            )}
          </div>
        </div>
        {chips.length > 0 && (
          <div className="screening-chips" role="group" aria-label="Aktywne filtry">
            {chips.map((chip) => (
              <button
                key={chip.key}
                type="button"
                className="pp-filter-chip"
                aria-label={`Usuń filtr: ${chip.label}`}
                onClick={() => {
                  set(chip.key, "any");
                  focusCount();
                }}
              >
                {chip.label}
                <X aria-hidden="true" className="pp-icon" />
              </button>
            ))}
            <Button variant="ghost" size="sm" onClick={clearFilters}>
              Wyczyść
            </Button>
          </div>
        )}
        {criteria.length > 0 && <EvidenceLegend />}
        {selected.length > 0 && (
          <div className="screening-compare-bar" role="region" aria-label="Porównanie">
            <p>
              Zaznaczono: <strong>{selected.length}</strong>
              {selected.length < 2 && (
                <span className="screening-compare-hint">
                  {" "}
                  · zaznacz co najmniej 2 osoby, żeby porównać wkład
                </span>
              )}
            </p>
            <div className="screening-compare-actions">
              <Button variant="ghost" size="sm" onClick={() => setSelection([])}>
                Wyczyść wybór
              </Button>
              {selected.length >= 2 ? (
                <Link
                  className={buttonVariants({ size: "sm" })}
                  to={compareTo(selected, listSearch)}
                  onClick={() => onUsage?.("compare")}
                >
                  <Table2 aria-hidden="true" />
                  Porównaj wkład
                </Link>
              ) : (
                <Button size="sm" disabled>
                  <Table2 aria-hidden="true" />
                  Porównaj wkład
                </Button>
              )}
            </div>
          </div>
        )}
        {visible.length ? (
          <ul className="board-cards" aria-label="Aplikacje">
            {visible.map((r) => {
              const isSelected = selected.includes(r.id);
              return (
                <li key={r.id} className="board-card" data-selected={isSelected}>
                  <div className="board-card-top">
                    <div className="board-card-check">
                      <Checkbox
                        checked={isSelected}
                        onCheckedChange={(on) =>
                          setSelection(
                            on ? [...selected, r.id] : selected.filter((x) => x !== r.id),
                          )
                        }
                        aria-label={`Zaznacz: ${r.name}`}
                      />
                    </div>
                    <div className="board-card-info">
                      <div className="board-card-name">
                        <h3>
                          <Link to={detailTo(r, listSearch)}>{r.name}</Link>
                        </h3>
                        <span className="screening-meta">
                          Aplikacja: {dateFormat.format(new Date(r.appliedAt))}
                        </span>
                      </div>
                      {r.project ? (
                        <>
                          <p className="board-card-project">
                            <span className="board-muted">Prezentowany projekt:</span>{" "}
                            <strong>„{r.project.title}”</strong>
                          </p>
                          <dl className="screening-facts">
                            <div>
                              <dt>Etap prezentowanego projektu:</dt>
                              <dd>{stageLabels[r.project.stage]}</dd>
                            </div>
                            <div>
                              <dt>Rola:</dt>
                              <dd>{roleLabels[r.project.role]}</dd>
                            </div>
                            <div>
                              <dt>Materiał:</dt>
                              <dd>{materialLabels[r.project.material]}</dd>
                            </div>
                          </dl>
                        </>
                      ) : (
                        <p className="board-row-excerpt">{r.excerpt}</p>
                      )}
                    </div>
                    <div className="board-card-side">
                      <dl className="board-card-meta">
                        <div>
                          <dt>Match Score</dt>
                          <dd>
                            <MatchScore score={r.matchScore} labelled />
                          </dd>
                        </div>
                        <div>
                          <dt>Status aplikacji</dt>
                          <dd>
                            <span className="board-status" data-status={r.statusKey}>
                              {r.statusLabel}
                            </span>
                          </dd>
                        </div>
                      </dl>
                      <Link
                        className={buttonVariants({ variant: "outline" })}
                        to={detailTo(r, listSearch)}
                        aria-label={`Zobacz szczegóły: ${r.name}`}
                      >
                        Zobacz szczegóły
                        <ArrowRight aria-hidden="true" />
                      </Link>
                    </div>
                  </div>
                  {r.criteria.length > 0 && (
                    <div className="board-card-evidence">
                      <p className="board-card-evidence-title">
                        Co pokazał(a) w odpowiedzi na pytania do oferty
                      </p>
                      <ul className="evidence-grid" aria-label={`Ocena AI: ${r.name}`}>
                        {r.criteria.map((c) => (
                          <li key={c.key}>
                            <EvidenceTile criterion={c} candidateName={r.name} onUsage={onUsage} />
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        ) : (
          <div className="screening-empty">
            <span className="screening-empty-mark" aria-hidden="true">
              <SearchX />
            </span>
            <h3>Nikt nie spełnia wybranych filtrów</h3>
            <p>
              Zmień filtry albo wyczyść je, żeby znów zobaczyć wszystkie {rows.length} aplikacji.
            </p>
            <Button variant="outline" onClick={clearFilters}>
              Wyczyść filtry
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}

/* ---------- Comparison table ("Porównaj wkład") ---------- */

export function CompareTable({
  rows,
  detailTo,
  renderStatus,
  onUsage,
}: {
  rows: BoardRow[];
  detailTo: (row: BoardRow) => To;
  renderStatus: (row: BoardRow) => ReactNode;
  onUsage?: (kind: BoardUsage) => void;
}) {
  const criteria = [...new Map(rows.flatMap((r) => r.criteria).map((c) => [c.key, c])).values()];
  const line: { label: string; render: (r: BoardRow) => ReactNode }[] = [
    { label: "Match Score", render: (r) => <MatchScore score={r.matchScore} labelled /> },
    { label: "Prezentowany projekt", render: (r) => r.project?.title ?? "—" },
    {
      label: "Etap prezentowanego projektu",
      render: (r) => (r.project ? stageLabels[r.project.stage] : "—"),
    },
    { label: "Rola", render: (r) => (r.project ? roleLabels[r.project.role] : "—") },
    {
      label: "Rodzaj materiału",
      render: (r) => (r.project ? materialLabels[r.project.material] : "—"),
    },
    ...criteria.map((c) => ({
      label: c.label,
      render: (r: BoardRow) => {
        const own = r.criteria.find((x) => x.key === c.key);
        return own ? (
          <EvidenceTile criterion={own} candidateName={r.name} onUsage={onUsage} />
        ) : (
          <span className="screening-meta">—</span>
        );
      },
    })),
    {
      label: "O co zapytać na rozmowie",
      render: (r) => {
        const missing = r.criteria.filter((c) => c.evaluation?.met === false);
        return missing.length ? (
          <ul className="screening-ask-list">
            {missing.map((c) => (
              <li key={c.key}>„{c.interviewQuestion}”</li>
            ))}
          </ul>
        ) : (
          <span className="screening-meta">
            {r.criteria.some((c) => !c.evaluation)
              ? "Ocena w toku"
              : "Wszystkie kryteria spełnione"}
          </span>
        );
      },
    },
    { label: "Status aplikacji", render: renderStatus },
  ];
  return (
    <div className="screening-table-wrap" role="region" aria-label="Tabela porównania" tabIndex={0}>
      <table className="screening-table">
        <caption className="sr-only">Porównanie wkładu {rows.length} kandydatów</caption>
        <thead>
          <tr>
            <td />
            {rows.map((r) => (
              <th key={r.id} scope="col">
                <Link to={detailTo(r)}>{r.name}</Link>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {line.map((l) => (
            <tr key={l.label}>
              <th scope="row">{l.label}</th>
              {rows.map((r) => (
                <td key={r.id}>{l.render(r)}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
