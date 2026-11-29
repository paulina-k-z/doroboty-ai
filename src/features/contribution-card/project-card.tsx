import { categoryLabels, materialLabels, roleLabels, stageLabels, type Project } from "./model";

/** Read-only project card shared by profile, application preview and employer views. */
export function ProjectCard({
  project,
  headingLevel = 3,
}: {
  project: Project;
  headingLevel?: 2 | 3 | 4;
}) {
  const Heading = `h${headingLevel}` as const;
  return (
    <article className="contribution-project">
      <Heading className="contribution-project-title">{project.title}</Heading>
      <FactsList project={project} />
      <dl className="contribution-project-body">
        <div>
          <dt>Własna praca</dt>
          <dd>{project.ownWork}</dd>
        </div>
        <div>
          <dt>Praca z innymi</dt>
          <dd>{project.withOthers}</dd>
        </div>
        <div>
          <dt>Rola AI</dt>
          <dd>{project.aiUse}</dd>
        </div>
      </dl>
    </article>
  );
}

/** Labelled, noninteractive project facts (stage "Demo" vs material "Demo lub koncepcja"). */
export function FactsList({
  project,
}: {
  project: Pick<Project, "categories" | "stage" | "role" | "material">;
}) {
  const facts = [
    ["Kategoria", project.categories.map((c) => categoryLabels[c]).join(" + ")],
    ["Etap", stageLabels[project.stage]],
    ["Rola", roleLabels[project.role]],
    ["Rodzaj materiału", materialLabels[project.material]],
  ] as const;
  return (
    <dl className="screening-facts">
      {facts.map(([label, value]) => (
        <div key={label}>
          <dt>{label}:</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}
