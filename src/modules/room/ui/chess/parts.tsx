import type { ReactNode } from "react";

/** Shared bits of the chess panel. */
export const focusRing = "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e08300]";
export const iconButton = `pointer-events-auto h-10 rounded-full bg-white/90 text-[13px] font-medium text-[#4c4c52] shadow-[0_2px_8px_rgba(0,0,0,0.25)] ring-1 ring-black/10 transition-colors hover:text-[#a85f00] ${focusRing}`;
const base = `min-h-10 rounded-[4px] px-3 text-[13.5px] font-semibold ring-1 transition-colors disabled:opacity-45 ${focusRing}`;
export const primary = `${base} bg-linear-to-b from-[#ffc964] to-[#f29b1c] text-[#3a2400] ring-[#e08300]/60 enabled:hover:from-[#ffd88e]`;
export const plain = `${base} bg-linear-to-b from-white to-[#ececf0] text-[#4c4c52] ring-black/10 enabled:hover:text-[#a85f00]`;

export function Heading({ children }: { children: ReactNode }) {
  return <h3 className="mt-3.5 mb-1.5 text-[13px] font-semibold text-[#5d5d64] first:mt-0">{children}</h3>;
}

/** One of a few, as a row of buttons. */
export function Choice<T extends string>({ label, value, options, onPick, columns = options.length }: { label: string; value: T; options: readonly { id: T; name: string }[]; onPick: (id: T) => void; columns?: number }) {
  return (
    <div role="group" aria-label={label} className="grid gap-1.5" style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}>
      {options.map((o) => (
        <button key={o.id} type="button" aria-pressed={o.id === value} onClick={() => onPick(o.id)} className={o.id === value ? primary : plain}>
          {o.name}
        </button>
      ))}
    </div>
  );
}
