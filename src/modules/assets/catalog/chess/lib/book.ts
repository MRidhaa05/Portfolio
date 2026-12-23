import { OPENINGS, type OpeningLine } from "../content/openings";
import { fromSan } from "./notation";
import { initialPosition, makeMove, positionKey, type Color, type Position } from "./rules";

/** The openings file, looked up by position. */
interface Entry {
  name?: string;
  /** His moves from here, with how often he plays each. */
  replies: { san: string; weight: number }[];
}
export type Book = Record<Color, Map<string, Entry>>;

export function buildBook(lines: OpeningLine[]): Book {
  const book: Book = { w: new Map(), b: new Map() };
  for (const { side, weight, moves } of lines) {
    let position = initialPosition();
    let key = positionKey(position);
    const at = (k: string) => {
      const map = book[side];
      if (!map.has(k)) map.set(k, { replies: [] });
      return map.get(k)!;
    };
    for (const [token] of moves.matchAll(/\{[^}]*\}|\S+/g)) {
      if (token.startsWith("{")) {
        at(key).name ??= token.slice(1, -1);
        continue;
      }
      const move = fromSan(position, token);
      if (!move) throw new Error(`Opening book: ${token} is not legal in "${moves}"`);
      if (position.turn === side) {
        const { replies } = at(key);
        const known = replies.find((r) => r.san === token);
        // Several lines through the same move don't make him play it more often.
        if (known) known.weight = Math.max(known.weight, weight);
        else replies.push({ san: token, weight });
      }
      position = makeMove(position, move);
      key = positionKey(position);
      at(key);
    }
  }
  return book;
}

let built: Book | null = null;
/** Built the first time it's needed. */
export const openingBook = () => (built ??= buildBook(OPENINGS));

/** His book move here, chosen at random by weight, or null once he's on his own. */
export function bookMove(position: Position, random = Math.random): string | null {
  const replies = openingBook()[position.turn].get(positionKey(position))?.replies ?? [];
  let pick = random() * replies.reduce((sum, r) => sum + r.weight, 0);
  return replies.find((r) => (pick -= r.weight) < 0)?.san ?? null;
}

/** Name of this position, if it has one. */
export function openingName(key: string): string | undefined {
  const { w, b } = openingBook();
  return w.get(key)?.name ?? b.get(key)?.name;
}
