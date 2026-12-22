import Link from "next/link";
import { siteConfig } from "@/shared/config";
import { about, contactLinks, projects, skills } from "../content/profile";
import { ProjectCard } from "./ProjectCard";

/**
 * The 2D portfolio website — what visitors see after "entering" the
 * computer in the room. Placeholder design for now; content comes from
 * `content/profile.ts`.
 */
export function PortfolioPage() {
  return (
    <div className="mx-auto max-w-4xl px-6 py-12 sm:py-20">
      <nav className="mb-16 flex items-center justify-between text-sm">
        <span className="font-semibold">{siteConfig.name}</span>
        <Link href="/" className="text-neutral-600 underline-offset-4 hover:underline">
          ← Back to my room
        </Link>
      </nav>

      <header className="mb-20">
        <p className="text-sm font-medium text-neutral-500">{siteConfig.role}</p>
        <h1 className="mt-2 text-4xl font-semibold tracking-tight sm:text-5xl">{about.headline}</h1>
        <p className="mt-6 max-w-2xl text-lg leading-relaxed text-neutral-600">{about.intro}</p>
        <ul className="mt-8 flex flex-wrap gap-2">
          {skills.map((skill) => (
            <li key={skill} className="rounded-full bg-white px-3 py-1 text-sm ring-1 ring-black/10">
              {skill}
            </li>
          ))}
        </ul>
      </header>

      <section aria-labelledby="projects" className="mb-20">
        <h2 id="projects" className="mb-6 text-xs font-semibold tracking-widest text-neutral-500 uppercase">
          Projects
        </h2>
        <div className="grid gap-4 sm:grid-cols-2">
          {projects.map((project) => (
            <ProjectCard key={project.title} project={project} />
          ))}
        </div>
      </section>

      <section aria-labelledby="contact">
        <h2 id="contact" className="mb-6 text-xs font-semibold tracking-widest text-neutral-500 uppercase">
          Contact
        </h2>
        <ul className="flex flex-wrap gap-4">
          {contactLinks.map((link) => (
            <li key={link.label}>
              <a href={link.href} className="font-medium underline underline-offset-4" target="_blank" rel="noreferrer">
                {link.label}
              </a>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
