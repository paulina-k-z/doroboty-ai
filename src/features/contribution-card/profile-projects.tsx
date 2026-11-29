import { useState, type FormEvent } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router";
import { Plus } from "lucide-react";
import { BackLink } from "@/components/back-link";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { Button, buttonVariants } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { FormSelect } from "@/components/ui/form-select";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { currentPerson } from "@/features/prototype/model";
import { Notice, NotFound } from "@/features/prototype/shell";
import { usePrototype } from "@/features/prototype/store";
import {
  categoryLabels,
  materialLabels,
  projectCategories,
  projectSchema,
  roleLabels,
  stageLabels,
  type Project,
} from "./model";
import { ProjectCard } from "./project-card";

export const projectQuestions = {
  ownWork: {
    label: "Co w tym projekcie było Twoją pracą?",
    hint: "Konkretne działania i decyzje, które podjęłaś lub podjąłeś samodzielnie.",
  },
  withOthers: {
    label: "Co zrobiliście razem z innymi i kto za co odpowiadał?",
    hint: "Oddziel swoją część od pracy zespołu, programistów lub kierownictwa.",
  },
  aiUse: {
    label: "Jaką rolę miało AI w Twojej pracy?",
    hint: "Co robiło AI, a co sprawdzałaś lub sprawdzałeś i decydowałaś lub decydowałeś Ty.",
  },
} as const;

export const materialHints: Record<Project["material"], string> = {
  usage: "Pokazuje, jak ludzie z tego korzystają i co się zmieniło w ich pracy.",
  demo: "Pokazuje narzędzie, prompty albo koncepcję, bez użycia przez ludzi.",
};

/** Projects section in the candidate profile (edit) and profile preview (read-only). */
export function ProfileProjects({ preview = false }: { preview?: boolean }) {
  const { state, run } = usePrototype();
  const person = currentPerson(state)!;
  const [params] = useSearchParams();
  const [deleting, setDeleting] = useState<Project | null>(null);
  const [message, setMessage] = useState("");
  const saved = params.get("projekt") === "zapisany";
  return (
    <section className="prototype-panel contribution-projects mt-6" aria-labelledby="projects">
      <div className="contribution-projects-head">
        <div>
          <h2 id="projects">Projekty</h2>
          <p className="screening-hint">
            Opisz każdy projekt raz. Przy aplikowaniu wskażesz projekt, który pracodawca ma ocenić.
          </p>
        </div>
        {!preview && (
          <Link className={buttonVariants({ variant: "outline" })} to="/app/profil/projekty/nowy">
            <Plus aria-hidden="true" />
            Dodaj projekt
          </Link>
        )}
      </div>
      {saved && !preview && <Notice>Projekt został zapisany.</Notice>}
      {person.projects.length ? (
        <ul className="contribution-project-list">
          {person.projects.map((project) => (
            <li key={project.id}>
              <ProjectCard project={project} headingLevel={3} />
              {!preview && (
                <div className="record-actions">
                  <Link
                    className={buttonVariants({ variant: "outline", size: "sm" })}
                    to={`/app/profil/projekty/${project.id}`}
                    aria-label={`Edytuj projekt: ${project.title}`}
                  >
                    Edytuj
                  </Link>
                  <Button
                    variant="ghost"
                    size="sm"
                    aria-label={`Usuń projekt: ${project.title}`}
                    onClick={() => setDeleting(project)}
                  >
                    Usuń
                  </Button>
                </div>
              )}
            </li>
          ))}
        </ul>
      ) : (
        <p>Nie masz jeszcze opisanych projektów.</p>
      )}
      <p role="status" className="sr-only">
        {message}
      </p>
      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(open) => !open && setDeleting(null)}
        title="Usunąć projekt?"
        description={`Projekt „${deleting?.title ?? ""}” zniknie z profilu. Wysłane aplikacje zachowają swoją kopię.`}
        label="Usuń projekt"
        pending={false}
        onConfirm={() => {
          if (deleting && run({ type: "project_delete", id: deleting.id })) {
            setMessage(`Usunięto projekt ${deleting.title}.`);
            setDeleting(null);
          }
        }}
      />
    </section>
  );
}

type Errors = Partial<Record<keyof Project, string>>;

export function ProjectEditorPage() {
  const { id } = useParams();
  const { state, run } = usePrototype();
  const person = currentPerson(state)!;
  const navigate = useNavigate();
  const existing = person.projects.find((p) => p.id === id);
  const [categories, setCategories] = useState<Project["categories"]>(existing?.categories ?? []);
  const [stage, setStage] = useState<Project["stage"]>(existing?.stage ?? "pilot");
  const [role, setRole] = useState<Project["role"]>(existing?.role ?? "led");
  const [material, setMaterial] = useState<Project["material"]>(existing?.material ?? "usage");
  const [errors, setErrors] = useState<Errors>({});
  if (id !== "nowy" && !existing) return <NotFound />;

  function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const parsed = projectSchema.safeParse({
      id: existing?.id ?? crypto.randomUUID(),
      title: String(data.get("title") ?? ""),
      categories,
      stage,
      role,
      material,
      ownWork: String(data.get("ownWork") ?? ""),
      withOthers: String(data.get("withOthers") ?? ""),
      aiUse: String(data.get("aiUse") ?? ""),
    });
    if (!parsed.success) {
      const next: Errors = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0] as keyof Project;
        next[key] ??=
          key === "categories"
            ? issue.message.startsWith("Wybierz")
              ? issue.message
              : "Wybierz od jednej do dwóch kategorii."
            : key === "title"
              ? "Podaj nazwę projektu."
              : "Opisz to w co najmniej 10 znakach.";
      }
      setErrors(next);
      const first = Object.keys(next)[0];
      document.getElementById(`project-${first}`)?.focus();
      return;
    }
    if (run({ type: "project_save", project: parsed.data }))
      navigate("/app/profil?projekt=zapisany");
  }

  const error = (key: keyof Project) =>
    errors[key] ? (
      <p id={`project-${key}-error`} className="error-message" role="alert">
        {errors[key]}
      </p>
    ) : null;
  const describedBy = (key: keyof Project, hint?: boolean) =>
    [hint ? `project-${key}-hint` : "", errors[key] ? `project-${key}-error` : ""]
      .filter(Boolean)
      .join(" ") || undefined;

  return (
    <section className="screening-page">
      <BackLink to="/app/profil">Wróć do profilu</BackLink>
      <header className="screening-header">
        <h1>{existing ? "Edytuj projekt" : "Nowy projekt"}</h1>
        <p>
          Opisz projekt raz. Oddziel to, co zrobiłaś lub zrobiłeś sam, od pracy z innymi, i pokaż,
          jak korzystałaś lub korzystałeś z AI.
        </p>
      </header>
      <form className="prototype-form contribution-form" noValidate onSubmit={save}>
        <label className="field">
          <span>Nazwa projektu</span>
          <Input
            id="project-title"
            name="title"
            maxLength={300}
            defaultValue={existing?.title}
            aria-invalid={errors.title ? true : undefined}
            aria-describedby={describedBy("title")}
          />
        </label>
        {error("title")}
        <fieldset
          className="contribution-fieldset"
          aria-describedby={describedBy("categories", true)}
        >
          <legend>Kategoria</legend>
          <p id="project-categories-hint" className="screening-hint">
            Wybierz najwyżej dwie: Build, Apply albo Lead.
          </p>
          <div className="contribution-checks">
            {projectCategories.map((c, index) => {
              const checked = categories.includes(c);
              return (
                <label key={c} className="contribution-check">
                  <Checkbox
                    id={index === 0 ? "project-categories" : undefined}
                    checked={checked}
                    disabled={!checked && categories.length >= 2}
                    onCheckedChange={(value) =>
                      setCategories((prev) => (value ? [...prev, c] : prev.filter((x) => x !== c)))
                    }
                  />
                  <span>{categoryLabels[c]}</span>
                </label>
              );
            })}
          </div>
        </fieldset>
        {error("categories")}
        <div className="grid gap-4 sm:grid-cols-3">
          <label className="field">
            <span>Etap projektu</span>
            <FormSelect
              ariaLabel="Etap projektu"
              value={stage}
              options={Object.entries(stageLabels).map(([value, label]) => ({ value, label }))}
              onValueChange={(v) => setStage(v as Project["stage"])}
            />
          </label>
          <label className="field">
            <span>Moja rola</span>
            <FormSelect
              ariaLabel="Moja rola"
              value={role}
              options={Object.entries(roleLabels).map(([value, label]) => ({ value, label }))}
              onValueChange={(v) => setRole(v as Project["role"])}
            />
          </label>
          <label className="field">
            <span>Rodzaj materiału</span>
            <FormSelect
              ariaLabel="Rodzaj materiału"
              value={material}
              options={Object.entries(materialLabels).map(([value, label]) => ({
                value,
                label,
              }))}
              onValueChange={(v) => setMaterial(v as Project["material"])}
            />
          </label>
        </div>
        <p className="screening-hint">{materialHints[material]}</p>
        {(Object.keys(projectQuestions) as (keyof typeof projectQuestions)[]).map((key) => (
          <div key={key} className="contribution-question">
            <label className="field">
              <span>{projectQuestions[key].label}</span>
              <Textarea
                id={`project-${key}`}
                name={key}
                rows={4}
                maxLength={2000}
                defaultValue={existing?.[key]}
                aria-invalid={errors[key] ? true : undefined}
                aria-describedby={describedBy(key, true)}
              />
            </label>
            <p id={`project-${key}-hint`} className="screening-hint">
              {projectQuestions[key].hint}
            </p>
            {error(key)}
          </div>
        ))}
        <div className="record-actions">
          <Button type="submit">Zapisz projekt</Button>
          <Link className={buttonVariants({ variant: "outline" })} to="/app/profil">
            Anuluj
          </Link>
        </div>
      </form>
    </section>
  );
}
