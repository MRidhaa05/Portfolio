"use client";

import { useEffect, useState } from "react";
import { ACCENTS, CUSTOM_OUTFIT, DESIGNS, mainColour, outfitById, OUTFITS, PIECES, shuffleLook, SWATCHES, useOutfitStore, type Look, type Piece, type PieceStyle } from "@/modules/avatar";
import { useMenuStore } from "../model/menu.store";
import { useRoomStore } from "../model/room.store";
import { useWardrobeStore } from "../model/wardrobe.store";
import { GarmentThumb } from "./GarmentThumb";
import { menuSound } from "./menu/actions";

type Tab = "outfits" | Piece;
const TABS: { id: Tab; label: string }[] = [
  { id: "outfits", label: "Outfits" },
  { id: "top", label: "Top" },
  { id: "bottom", label: "Trousers" },
  { id: "shoes", label: "Shoes" },
];
const ring = "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f2b544]";
const tile = (on: boolean) => `rounded-xl ring-1 transition-colors ${ring} ${on ? "bg-white text-neutral-900 ring-white" : "bg-white/8 text-white ring-white/12 hover:bg-white/16"}`;

/** Shown while the wardrobe is open: whole outfits, or your own mix piece by piece. */
export function WardrobeOverlay() {
  const open = useRoomStore((s) => s.focusedId === "wardrobe");
  const menuOpen = useMenuStore((s) => s.phase !== "closed");
  // Face forward again once you leave.
  useEffect(() => {
    if (!open) useWardrobeStore.setState({ turned: false });
  }, [open]);
  return open && !menuOpen ? <WardrobePanel /> : null;
}

function WardrobePanel() {
  const { look, outfitId, mix, setLook } = useOutfitStore();
  const turned = useWardrobeStore((s) => s.turned);
  const [tab, setTab] = useState<Tab>("outfits");
  const [past, setPast] = useState<Look[]>([]);

  /** Every change goes through here, so it can be undone. `live`: dragging in the colour picker. */
  const change = (next: Look, live = false) => {
    if (!live) {
      setPast((p) => [...p.slice(-29), look]);
      menuSound("equip");
    }
    setLook(next);
  };
  const undo = () => {
    const last = past.at(-1);
    if (!last) return;
    setPast(past.slice(0, -1));
    setLook(last);
    menuSound("back");
  };

  const outfits = mix ? [...OUTFITS, outfitById(CUSTOM_OUTFIT, mix)] : OUTFITS;
  const action = `flex-1 rounded-full bg-white/10 px-3 py-2 text-[13px] font-medium text-white ring-1 ring-white/15 transition-colors enabled:hover:bg-white/20 disabled:opacity-40 ${ring}`;

  return (
    <section
      aria-label="Wardrobe"
      className="pointer-events-auto absolute inset-x-0 bottom-0 z-20 flex h-[50dvh] flex-col rounded-t-2xl bg-neutral-900/88 text-white shadow-2xl ring-1 ring-white/10 backdrop-blur-md md:inset-x-auto md:top-24 md:right-8 md:bottom-28 md:h-auto md:w-[360px] md:rounded-2xl"
    >
      <header className="px-5 pt-4 pb-3">
        <h2 className="text-lg leading-tight font-semibold">What am I wearing today?</h2>
        <p className="mt-0.5 truncate text-[13px] text-white/65">{outfitById(outfitId, mix).name}</p>
      </header>

      <div role="tablist" aria-label="Wardrobe sections" className="mx-5 flex shrink-0 rounded-full bg-white/8 p-1">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={tab === t.id}
            onClick={() => setTab(t.id)}
            className={`flex-1 rounded-full py-1.5 text-[13px] font-medium transition-colors ${ring} ${tab === t.id ? "bg-white text-neutral-900" : "text-white/75 hover:text-white"}`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div key={tab} role="tabpanel" className="sao-scroll min-h-0 flex-1 overflow-y-auto py-4 pr-2.5 pl-5 [--thumb:rgba(255,255,255,0.34)] [scrollbar-gutter:stable]">
        {tab === "outfits" ? (
          <ul className="grid grid-cols-2 gap-2">
            {outfits.map((outfit) => {
              const [name, style] = outfit.name.split(" · ");
              const on = outfit.id === outfitId;
              return (
                <li key={outfit.id}>
                  <button type="button" aria-pressed={on} title={outfit.description} onClick={() => !on && change(outfit.look)} className={`w-full p-2.5 text-left ${tile(on)}`}>
                    <span className="flex items-center justify-between">
                      {PIECES.map((piece) => (
                        <GarmentThumb key={piece} piece={piece} style={outfit.look[piece]} size={42} />
                      ))}
                    </span>
                    <span className="mt-1.5 block truncate text-[13px] font-semibold">{name}</span>
                    <span className={`block text-xs ${on ? "text-neutral-600" : "text-white/65"}`}>{on ? "Wearing" : style}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        ) : (
          <PieceEditor
            piece={tab}
            style={look[tab]}
            onChange={(next, live) => change({ ...look, [tab]: { ...look[tab], ...next } } as Look, live)}
            onPickStart={() => setPast((p) => [...p.slice(-29), look])}
          />
        )}
      </div>

      <footer className="flex gap-2 border-t border-white/10 px-5 py-3">
        <button type="button" aria-pressed={turned} className={action} onClick={() => useWardrobeStore.setState({ turned: !turned })}>
          {turned ? "Face front" : "Turn around"}
        </button>
        <button type="button" className={action} onClick={() => change(shuffleLook())}>
          Shuffle
        </button>
        <button type="button" className={action} disabled={!past.length} onClick={undo}>
          Undo
        </button>
      </footer>
    </section>
  );
}

interface EditorProps {
  piece: Piece;
  style: PieceStyle;
  onChange: (change: Partial<PieceStyle>, live?: boolean) => void;
  /** The colour picker is about to change things (one step to undo, however long you drag). */
  onPickStart: () => void;
}

function PieceEditor({ piece, style, onChange, onPickStart }: EditorProps) {
  const color = mainColour(piece, style);
  return (
    <>
      <h3 className="mb-2 text-[13px] font-medium text-white/75">Design</h3>
      <div className="grid grid-cols-3 gap-2">
        {DESIGNS[piece].map((design) => {
          const on = design.id === style.design;
          return (
            <button key={design.id} type="button" aria-pressed={on} onClick={() => !on && onChange({ design: design.id })} className={`flex flex-col items-center gap-1 px-1 pt-2 pb-1.5 ${tile(on)}`}>
              <GarmentThumb piece={piece} style={{ ...style, design: design.id }} size={58} />
              <span className="text-xs font-medium">{design.name}</span>
            </button>
          );
        })}
      </div>
      {style.design !== "barefoot" && <Swatches label="Colour" value={color} options={SWATCHES[piece]} onPick={(c, live) => onChange({ color: c }, live)} onPickStart={onPickStart} />}
      {style.design !== "plain" && style.design !== "barefoot" && <Swatches label="Second colour" value={style.accent} options={ACCENTS} onPick={(c, live) => onChange({ accent: c }, live)} onPickStart={onPickStart} />}
    </>
  );
}

function Swatches({ label, value, options, onPick, onPickStart }: { label: string; value: string; options: string[]; onPick: (color: string, live?: boolean) => void; onPickStart: () => void }) {
  const own = !options.includes(value);
  const dot = `h-8 w-8 rounded-full ring-1 ring-white/30 transition-transform hover:scale-110 ${ring}`;
  const chosen = "outline-2 outline-offset-2 outline-white";
  return (
    <fieldset className="mt-4">
      <legend className="mb-2 text-[13px] font-medium text-white/75">{label}</legend>
      <div className="flex flex-wrap gap-2.5">
        {options.map((c) => (
          <button key={c} type="button" aria-label={`${label} ${c}`} aria-pressed={c === value} onClick={() => c !== value && onPick(c)} style={{ background: c }} className={`${dot} ${c === value ? chosen : ""}`} />
        ))}
        {/* Any other colour */}
        <label title="Any colour" className={`relative grid cursor-pointer place-items-center text-base leading-none font-semibold text-white has-focus-visible:ring-2 has-focus-visible:ring-[#f2b544] ${dot} ${own ? chosen : ""}`} style={{ background: own ? value : "conic-gradient(#d9534f,#e3b23c,#4b8a5e,#4fa3d9,#8a6fb0,#d9534f)" }}>
          <span className="sr-only">{label}: any colour</span>
          <input type="color" value={value} onClick={onPickStart} onChange={(e) => onPick(e.target.value, true)} className="absolute inset-0 h-full w-full cursor-pointer opacity-0" />
        </label>
      </div>
    </fieldset>
  );
}
