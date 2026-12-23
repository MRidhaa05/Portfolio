import Link from "next/link";
import { LICENSES, MODEL_CREDITS, siteConfig, type ModelCredit } from "@/shared/config";

const link = "font-medium underline decoration-neutral-400 underline-offset-4 hover:decoration-current";

function Out({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noreferrer" className={link}>
      {children}
    </a>
  );
}

/** One work: title, author, licence and what was changed, as the licences ask. */
function Credit({ credit: c }: { credit: ModelCredit }) {
  const license = LICENSES[c.license];
  return (
    <li className="py-5">
      <p className="font-medium">{c.url ? <Out href={c.url}>{c.title}</Out> : c.title}</p>
      <p className="mt-1 text-sm text-neutral-600">
        {c.author ? <>by {c.authorUrl ? <Out href={c.authorUrl}>{c.author}</Out> : c.author}, from </> : "From "}
        {c.source}. Licence: <Out href={license.url}>{license.name}</Out>.
      </p>
      {c.note && <p className="mt-1 text-sm text-neutral-600">{c.note}</p>}
      {c.changes && <p className="mt-1 text-sm text-neutral-600">Changes: {c.changes}.</p>}
    </li>
  );
}

/** Everyone whose 3D models are in the room, with links to each work and its licence. */
export function CreditsPage() {
  return (
    <div className="mx-auto max-w-3xl px-6 py-12 sm:py-20">
      <nav className="mb-16 flex items-center justify-between text-sm">
        <span className="font-semibold">{siteConfig.name}</span>
        <Link href="/" className="text-neutral-600 underline-offset-4 hover:underline">
          ← Back to my room
        </Link>
      </nav>
      <main>
        <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">Credits</h1>
        <p className="mt-6 text-lg leading-relaxed text-neutral-600">
          Much of my room is built from models other people made and shared. Thank you. Each one is listed with its licence and what I changed.
        </p>
        <ul className="mt-10 divide-y divide-black/10 border-y border-black/10">
          {MODEL_CREDITS.map((c) => (
            <Credit key={c.id} credit={c} />
          ))}
        </ul>
      </main>
    </div>
  );
}
