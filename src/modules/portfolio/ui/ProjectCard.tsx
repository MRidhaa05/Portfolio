import type { Project } from "../content/profile";

export function ProjectCard({ project }: { project: Project }) {
  return (
    <article className="flex flex-col rounded-2xl bg-white p-6 ring-1 ring-black/5">
      <h3 className="text-lg font-semibold">{project.title}</h3>
      <p className="mt-2 flex-1 text-sm leading-relaxed text-neutral-600">{project.summary}</p>
      <ul className="mt-4 flex flex-wrap gap-1.5">
        {project.tech.map((t) => (
          <li key={t} className="rounded-md bg-neutral-100 px-2 py-0.5 text-xs text-neutral-700">
            {t}
          </li>
        ))}
      </ul>
      {(project.url || project.repo) && (
        <div className="mt-4 flex gap-4 text-sm font-medium">
          {project.url && (
            <a href={project.url} target="_blank" rel="noreferrer" className="underline underline-offset-4">
              Live
            </a>
          )}
          {project.repo && (
            <a href={project.repo} target="_blank" rel="noreferrer" className="underline underline-offset-4">
              Code
            </a>
          )}
        </div>
      )}
    </article>
  );
}
