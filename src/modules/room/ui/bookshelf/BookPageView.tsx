"use client";

import Image from "next/image";
import { useState } from "react";
import type { Picture } from "@/modules/portfolio";
import type { BookPage } from "../../lib/shelfBooks";

/** Sizes are in `em` so a page scales with the book, like print. */
const heading = "font-serif text-[1.65em] leading-[1.15] font-semibold text-balance text-[#2b2118]";

export function PlaceholderMark() {
  return <span className="inline-block rounded-[0.2em] border border-dashed border-[#a8641f] px-[0.6em] py-[0.15em] font-sans text-[0.72em] font-semibold tracking-wide text-[#8a4d12]">Placeholder text</span>;
}

/** A picture that fills its frame, or an empty frame until there's a file for it. */
function Photo({ picture, onZoom }: { picture: Picture; onZoom?: (picture: Picture) => void }) {
  const [missing, setMissing] = useState(false);
  if (!picture.src || missing) {
    return (
      <div className="grid h-full place-items-center rounded-[0.2em] border-2 border-dashed border-[#c9b99c] bg-[#efe6d3] p-[1em] text-center font-sans text-[0.85em] text-[#7a6a52]">
        <span>
          Picture to come
          {picture.src && <span className="mt-[0.3em] block font-mono text-[0.85em] break-all">public{picture.src}</span>}
        </span>
      </div>
    );
  }
  const image = <Image src={picture.src} alt={picture.caption} fill sizes="(min-width: 820px) 45vw, 90vw" className={`rounded-[0.2em] ${onZoom ? "object-cover" : "object-contain"}`} onError={() => setMissing(true)} />;
  if (!onZoom) return image;
  return (
    <button type="button" aria-label={`Enlarge: ${picture.caption}`} onClick={() => onZoom(picture)} className="absolute inset-0 cursor-zoom-in focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2b2118]">
      {image}
    </button>
  );
}

function Contents({ page, color, onZoom }: { page: BookPage; color: string; onZoom: (picture: Picture) => void }) {
  switch (page.kind) {
    case "title":
      return (
        <div className="m-auto text-center">
          <p className="font-sans text-[0.8em] text-[#7a6a52]">{page.kicker}</p>
          <h2 className="mt-[0.5em] font-serif text-[2.2em] leading-[1.1] font-semibold text-balance text-[#2b2118]">{page.title}</h2>
          <div className="mx-auto my-[1.2em] h-[0.15em] w-[3.5em]" style={{ background: color }} />
          {page.subtitle && <p className="font-serif text-[1.05em] leading-relaxed text-pretty text-[#4c3f30]">{page.subtitle}</p>}
          {page.placeholder && <p className="mt-[1.4em]"><PlaceholderMark /></p>}
        </div>
      );
    case "text":
      return (
        <div className="my-auto">
          <h3 className={heading}>{page.heading}</h3>
          <p className="mt-[0.9em] font-serif text-[1.08em] leading-[1.65] text-pretty whitespace-pre-line text-[#3d3226]">{page.text}</p>
        </div>
      );
    case "list":
      return (
        <div className="my-auto">
          <h3 className={heading}>{page.heading}</h3>
          {page.items.length > 0 && (
            <ul className="mt-[1em] font-serif text-[1.08em] text-[#3d3226]">
              {page.items.map((i) => (
                <li key={i} className="border-b border-[#ddceb2] py-[0.45em]">
                  {i}
                </li>
              ))}
            </ul>
          )}
          <div className="mt-[1.3em] flex flex-wrap gap-[0.6em]">
            {page.links.map(({ label, href }) => (
              <a
                key={label}
                href={href}
                {...(href.startsWith("/") ? {} : { target: "_blank", rel: "noreferrer" })}
                className="rounded-[0.3em] px-[0.9em] py-[0.5em] font-sans text-[0.9em] font-medium text-white hover:brightness-125 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2b2118]"
                style={{ background: color }}
              >
                {label}
              </a>
            ))}
          </div>
        </div>
      );
    case "pictures":
      return (
        <div className="flex min-h-0 flex-1 flex-col gap-[1.3em]">
          {page.pictures.map((picture) => (
            <figure key={picture.caption} className="flex min-h-0 flex-1 flex-col">
              <div className="relative min-h-0 flex-1">
                <Photo picture={picture} onZoom={onZoom} />
              </div>
              <figcaption className="mt-[0.6em] font-serif text-[0.95em] text-[#4c3f30]">{picture.caption}</figcaption>
            </figure>
          ))}
        </div>
      );
    case "cover":
      return page.src ? (
        <div className="relative min-h-0 flex-1">
          <Photo picture={{ src: page.src, caption: `Cover of ${page.title}` }} />
        </div>
      ) : (
        <div className="m-auto aspect-2/3 h-[80%]">
          <BookCover title={page.title} by={page.by} color={color} />
        </div>
      );
    default:
      return null;
  }
}

/** The outside of a book, printed like the ones on the shelf. */
export function BookCover({ title, by, color }: { title: string; by?: string; color: string }) {
  return (
    <div className="relative h-full w-full rounded-r-[0.4em] rounded-l-[0.15em] p-[1em] shadow-[inset_0.5em_0_0.6em_-0.4em_rgba(0,0,0,0.5)]" style={{ background: color }}>
      <div className="flex h-full flex-col items-center justify-center border-[0.15em] border-double border-[#e6cf9a] p-[1em] text-center">
        <p className="font-serif text-[1.8em] leading-tight font-semibold text-balance text-[#f6efdf]">{title}</p>
        {by && <p className="mt-[0.8em] font-serif text-[1em] text-[#e6cf9a]">{by}</p>}
      </div>
    </div>
  );
}

/** One sheet of paper: `side` puts the shadow of the fold on the right edge of it. */
export function BookPageView({ page, side, color, onZoom }: { page: BookPage | undefined; side: "left" | "right"; color: string; onZoom: (picture: Picture) => void }) {
  const fold = side === "left" ? "linear-gradient(270deg, rgba(70,45,15,0.28), rgba(70,45,15,0.06) 7%, transparent 16%)" : "linear-gradient(90deg, rgba(70,45,15,0.28), rgba(70,45,15,0.06) 7%, transparent 16%)";
  return (
    <div className={`h-full w-full overflow-hidden bg-[#f8f1e2] ${side === "left" ? "rounded-l-[0.3em]" : "rounded-r-[0.3em]"}`} style={{ backgroundImage: fold }}>
      <div className={`sao-scroll flex h-full flex-col overflow-y-auto py-[2.4em] ${side === "left" ? "pr-[2.6em] pl-[2.1em]" : "pr-[2.1em] pl-[2.6em]"}`}>{page && <Contents page={page} color={color} onZoom={onZoom} />}</div>
    </div>
  );
}
