import { createRandom } from "@/shared/lib";
import { createCanvasTexture } from "@/shared/three";

/** A rectangle of the picture, in pixels from its top left corner. */
export interface Area { x: number; y: number; w: number; h: number }

export interface Book {
  title: string[];
  cloth: string;
  /** Title label on the spine. */
  label: string;
  /** Thickness, height and depth, in metres. */
  size: [number, number, number];
}

export const BOOKS: Book[] = [
  { title: ["SEERAH"], cloth: "#1f4d3c", label: "#5e1f22", size: [0.038, 0.238, 0.168] },
  { title: ["FORTY", "HADITH"], cloth: "#7c2f2a", label: "#22201f", size: [0.026, 0.212, 0.15] },
  { title: ["TAFSIR"], cloth: "#1f3358", label: "#6d2526", size: [0.044, 0.246, 0.172] },
  { title: ["DAILY", "DUAS"], cloth: "#a9793a", label: "#3c2a1c", size: [0.024, 0.198, 0.142] },
  { title: ["STORIES OF", "THE PROPHETS"], cloth: "#4a2c45", label: "#1d2b2a", size: [0.036, 0.226, 0.162] },
];
/** Heights of the raised bands on a spine, from 0 (bottom) to 1. */
export const BANDS = [0.13, 0.33, 0.62, 0.82] as const;

export const SIZE = 1024;
const GOLD = "#d8b566";
const SPINE = 136;
const SIDE = SPINE * BOOKS.length;

export const spineArea = (i: number): Area => ({ x: i * SPINE, y: 0, w: SPINE, h: SIZE });
/** The front one's side: a gilt frame round a star. */
export const COVER: Area = { x: SIDE, y: 0, w: SIZE - SIDE, h: 480 };
export const clothArea = (i: number): Area => ({ x: SIDE + i * 68, y: 484, w: 64, h: 120 });
export const PAGES: Area = { x: SIDE, y: 610, w: 160, h: 200 };
const AMBERS = ["#a8551b", "#b8651f", "#96461a", "#bf7126", "#a34e1c", "#8a3f17"] as const;
export const amberArea = (i: number): Area => ({ x: SIDE + (i % AMBERS.length) * 56, y: 820, w: 52, h: 90 });
export const SILK: Area = { x: SIDE, y: 920, w: 300, h: 100 };

export function createPicture() {
  const random = createRandom(77);
  return createCanvasTexture(SIZE, SIZE, (ctx) => {
    /** Woven book cloth: a flat colour with fine crossed threads. */
    const cloth = ({ x, y, w, h }: Area, colour: string) => {
      ctx.fillStyle = colour;
      ctx.fillRect(x, y, w, h);
      for (let i = 0; i < (w * h) / 26; i++) {
        ctx.fillStyle = random() < 0.5 ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.08)";
        const across = random() < 0.5;
        ctx.fillRect(x + random() * (w - 8), y + random() * (h - 8), across ? 8 : 1.5, across ? 1.5 : 8);
      }
    };
    /** An eight-pointed star: two squares, one turned. `tall` makes up for a picture that is squashed on the book. */
    const star = (cx: number, cy: number, r: number, line: number, tall = 1) => {
      ctx.lineWidth = line;
      ctx.strokeStyle = GOLD;
      for (const turn of [0, Math.PI / 4]) {
        ctx.beginPath();
        for (let k = 0; k < 4; k++) ctx.lineTo(cx + r * Math.cos(turn + (k * Math.PI) / 2), cy + tall * r * Math.sin(turn + (k * Math.PI) / 2));
        ctx.closePath();
        ctx.stroke();
      }
    };

    BOOKS.forEach((book, i) => {
      const tall = SIZE / book.size[1] / (SPINE / book.size[0]);
      const { x, w, h } = spineArea(i);
      cloth(spineArea(i), book.cloth);
      cloth(clothArea(i), book.cloth);
      // The joints down both sides are in shadow.
      const shade = ctx.createLinearGradient(x, 0, x + w, 0);
      shade.addColorStop(0, "rgba(0,0,0,0.4)");
      shade.addColorStop(0.18, "rgba(0,0,0,0)");
      shade.addColorStop(0.82, "rgba(0,0,0,0)");
      shade.addColorStop(1, "rgba(0,0,0,0.4)");
      ctx.fillStyle = shade;
      ctx.fillRect(x, 0, w, h);

      ctx.fillStyle = GOLD;
      for (const at of BANDS) for (const off of [-19, 15]) ctx.fillRect(x, h * (1 - at) + off, w, 4);
      for (const y of [22, 32, h - 36, h - 26]) ctx.fillRect(x, y, w, 4);

      // The title, reading down its label between the middle two bands.
      const [top, bottom] = [h * (1 - BANDS[2]) + 26, h * (1 - BANDS[1]) - 26];
      ctx.fillStyle = book.label;
      ctx.fillRect(x + 12, top, w - 24, bottom - top);
      ctx.strokeStyle = GOLD;
      ctx.lineWidth = 2.5;
      ctx.strokeRect(x + 18, top + 6, w - 36, bottom - top - 12);
      ctx.save();
      ctx.translate(x + w / 2, (top + bottom) / 2);
      ctx.rotate(Math.PI / 2);
      ctx.fillStyle = "#f0d793";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      const size = book.title.length > 1 ? 34 : 50;
      ctx.font = `600 ${size}px Georgia, serif`;
      book.title.forEach((line, k) => ctx.fillText(line, 0, (k - (book.title.length - 1) / 2) * size * 1.12 + 2, bottom - top - 30));
      ctx.restore();
      for (const at of [(BANDS[0] + BANDS[1]) / 2, (BANDS[2] + BANDS[3]) / 2]) star(x + w / 2, h * (1 - at), 34, 3.5, tall);
    });

    cloth(COVER, BOOKS[0].cloth);
    ctx.strokeStyle = GOLD;
    for (const [inset, line] of [[20, 5], [32, 2]]) {
      ctx.lineWidth = line;
      ctx.strokeRect(COVER.x + inset, COVER.y + inset, COVER.w - inset * 2, COVER.h - inset * 2);
    }
    const middle = [COVER.x + COVER.w / 2, COVER.y + COVER.h / 2] as const;
    star(...middle, 92, 5);
    star(...middle, 74, 2.5);
    star(...middle, 34, 3);
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) star(middle[0] + sx * (COVER.w / 2 - 62), middle[1] + sy * (COVER.h / 2 - 62), 17, 2.5);

    ctx.fillStyle = "#e6dac0";
    ctx.fillRect(PAGES.x, PAGES.y, PAGES.w, PAGES.h);
    for (let x = 0; x < PAGES.w; x += 3) {
      ctx.fillStyle = `rgba(110,85,50,${0.1 + random() * 0.25})`;
      ctx.fillRect(PAGES.x + x, PAGES.y, 1.2, PAGES.h);
    }
    // Amber is darker at the ends of a bead, where the hole is, with a cloudy glow round the middle.
    AMBERS.forEach((colour, i) => {
      const { x, y, w, h } = amberArea(i);
      const glow = ctx.createLinearGradient(0, y, 0, y + h);
      glow.addColorStop(0, "#4a1f0c");
      glow.addColorStop(0.3, colour);
      glow.addColorStop(0.7, colour);
      glow.addColorStop(1, "#4a1f0c");
      ctx.fillStyle = glow;
      ctx.fillRect(x, y, w, h);
      for (let k = 0; k < 14; k++) {
        ctx.fillStyle = "rgba(255,196,110,0.16)";
        ctx.fillRect(x + random() * (w - 14), y + 24 + random() * (h - 52), 14, 4);
      }
    });
    ctx.fillStyle = "#1d5a45";
    ctx.fillRect(SILK.x, SILK.y, SILK.w, SILK.h);
    for (let x = 0; x < SILK.w; x += 4) {
      ctx.fillStyle = random() < 0.5 ? "rgba(150,230,190,0.22)" : "rgba(0,0,0,0.25)";
      ctx.fillRect(SILK.x + x, SILK.y, 2, SILK.h);
    }
  });
}
