import type { Color } from "../lib/rules";

/**
 * The openings he plays. Edit freely: one line per variation, in normal notation.
 *  - `side`: which colour he plays it with. Your moves are in there too, so he knows
 *    the answer; if you play something else he thinks for himself.
 *  - `{Name}` names the position after the move before it (shown while you play).
 *  - `weight`: how often he picks it when he has a choice (2 = twice as often as 1).
 * Lines are matched by position, so a different order of moves finds the same line.
 * `npm run test` checks that every move is legal.
 */
export interface OpeningLine {
  side: Color;
  weight: number;
  moves: string;
}

const LONDON: OpeningLine[] = [
  { side: "w", weight: 6, moves: "d4 {Queen's Pawn Opening} d5 Bf4 {London System} Nf6 e3 e6 Nf3 Bd6 Bg3 {London System, main line} O-O Bd3 c5 c3 Nc6 Nbd2 b6 Ne5" },
  { side: "w", weight: 6, moves: "d4 d5 Bf4 Nf6 e3 c5 c3 Nc6 Nd2 e6 Ngf3 Bd6 Bg3 O-O Bd3 b6 Ne5" },
  { side: "w", weight: 6, moves: "d4 d5 Bf4 c5 e3 Nc6 c3 Qb6 Qb3 {London System, queens face to face} c4 Qc2 Nf6 Nd2 g6 Ngf3" },
  { side: "w", weight: 6, moves: "d4 d5 Bf4 Nf6 e3 c5 c3 Qb6 Qb3 {London System, queens face to face} c4 Qc2 Nc6 Nf3" },
  { side: "w", weight: 6, moves: "d4 d5 Bf4 Nf6 e3 Bf5 c4 {London System with c4} e6 Nc3 c6 Nf3" },
  { side: "w", weight: 6, moves: "d4 d5 Bf4 e6 e3 Bd6 Bg3 Nf6 Nf3" },
  { side: "w", weight: 6, moves: "d4 d5 Bf4 c6 e3 Bf5 Nf3 e6 c4 Nf6 Nc3" },
  { side: "w", weight: 6, moves: "d4 Nf6 {Indian Defence} Bf4 {London System} g6 Nf3 Bg7 e3 {London against the King's Indian} O-O Be2 d6 h3 Nbd7 O-O b6 c3" },
  { side: "w", weight: 6, moves: "d4 Nf6 Bf4 d5 e3 g6 Nf3 Bg7 Be2 O-O O-O c5 c3" },
  { side: "w", weight: 6, moves: "d4 Nf6 Bf4 e6 e3 c5 Nf3 Nc6 c3 d5 Nbd2" },
  { side: "w", weight: 6, moves: "d4 Nf6 Bf4 e6 e3 b6 Nf3 Bb7 Bd3 Be7 h3 O-O O-O" },
  { side: "w", weight: 6, moves: "d4 Nf6 Bf4 c5 e3 Qb6 Nc3 {London System, the b2 gambit}" },
  { side: "w", weight: 6, moves: "d4 f5 {Dutch Defence} Bf4 {London against the Dutch} Nf6 e3 e6 Nf3 Be7 Bd3 O-O O-O d6 c4" },
  { side: "w", weight: 6, moves: "d4 e6 Bf4 d5 e3 c5 c3 Nc6 Nd2" },
  { side: "w", weight: 6, moves: "d4 g6 Bf4 Bg7 e3 d6 Nf3 Nf6 Be2" },
  { side: "w", weight: 6, moves: "d4 d6 Bf4 Nf6 Nf3 g6 e3 Bg7 Be2 O-O h3" },
  { side: "w", weight: 6, moves: "d4 c5 d5 {Old Benoni} e6 e4 exd5 exd5 d6 Nc3" },
  // The sharper cousin, with the knight out first.
  { side: "w", weight: 2, moves: "d4 d5 Nc3 Nf6 Bf4 {Jobava London} c5 e3 cxd4 exd4 a6 Nf3 Nc6" },
  { side: "w", weight: 2, moves: "d4 d5 Nc3 Nf6 Bf4 e6 Nb5 {Jobava London, Nb5} Na6 e3 Be7 Nf3 O-O" },
  { side: "w", weight: 2, moves: "d4 d5 Nc3 Nf6 Bf4 g6 e3 Bg7 h4 {Jobava London, h-pawn attack}" },
  { side: "w", weight: 2, moves: "d4 d5 Nc3 Nf6 Bf4 a6 e3 e6 Nf3 c5 Be2" },
  { side: "w", weight: 2, moves: "d4 d5 Nc3 Nf6 Bf4 Bf5 f3 e6 g4 Bg6" },
];

const OTHER_WHITE: OpeningLine[] = [
  { side: "w", weight: 1, moves: "d4 d5 c4 {Queen's Gambit} e6 Nc3 {Queen's Gambit Declined} Nf6 Bg5 Be7 e3 O-O Nf3 h6 Bh4 b6" },
  { side: "w", weight: 1, moves: "d4 d5 c4 dxc4 {Queen's Gambit Accepted} e3 Nf6 Bxc4 e6 Nf3 c5 O-O a6" },
  { side: "w", weight: 1, moves: "d4 d5 c4 c6 {Slav Defence} Nf3 Nf6 Nc3 dxc4 a4 Bf5 e3 e6 Bxc4 Bb4 O-O" },
  { side: "w", weight: 1, moves: "d4 Nf6 c4 e6 g3 {Catalan Opening} d5 Bg2 Be7 Nf3 O-O O-O dxc4 Qc2 a6 Qxc4" },
  { side: "w", weight: 1, moves: "d4 Nf6 c4 g6 Nc3 Bg7 e4 d6 Nf3 {King's Indian Defence} O-O Be2 e5 O-O" },
  { side: "w", weight: 1, moves: "d4 Nf6 c4 c5 d5 {Benoni Defence} e6 Nc3 exd5 cxd5 d6 e4" },
  { side: "w", weight: 2, moves: "e4 {King's Pawn Opening} e5 Nc3 {Vienna Game} Nf6 f4 {Vienna Gambit} d5 fxe5 Nxe4 Nf3" },
  { side: "w", weight: 2, moves: "e4 e5 Nc3 Nf6 f4 exf4 e5 Ng8 Nf3 d6 d4" },
  { side: "w", weight: 2, moves: "e4 e5 Nc3 Nc6 Bc4 Nf6 d3 Bc5" },
  { side: "w", weight: 2, moves: "e4 c5 {Sicilian Defence} Nc3 {Closed Sicilian} Nc6 g3 g6 Bg2 Bg7 d3 d6" },
  { side: "w", weight: 2, moves: "e4 e6 {French Defence} d4 d5 Nc3 Nf6 e5 Nfd7 f4 c5 Nf3" },
  { side: "w", weight: 2, moves: "e4 c6 {Caro-Kann Defence} d4 d5 e5 {Caro-Kann, Advance} Bf5 Nf3 e6 Be2 c5 Be3" },
  { side: "w", weight: 2, moves: "e4 d5 {Scandinavian Defence} exd5 Qxd5 Nc3 Qa5 d4 Nf6 Nf3" },
];

const CARO_KANN: OpeningLine[] = [
  // Advance: 3.e5
  { side: "b", weight: 3, moves: "e4 {King's Pawn Opening} c6 {Caro-Kann Defence} d4 d5 e5 {Caro-Kann, Advance} Bf5 Nf3 {Caro-Kann, Advance, Short} e6 Be2 c5 Be3 cxd4 Nxd4 Ne7" },
  { side: "b", weight: 3, moves: "e4 c6 d4 d5 e5 Bf5 h4 {Caro-Kann, Advance, Tal} h5 Bd3 Bxd3 Qxd3 e6" },
  { side: "b", weight: 3, moves: "e4 c6 d4 d5 e5 Bf5 Nc3 e6 g4 Bg6 Nge2 {Caro-Kann, Advance, Van der Wiel} c5" },
  { side: "b", weight: 3, moves: "e4 c6 d4 d5 e5 Bf5 Bd3 Bxd3 Qxd3 e6 Nf3 Qa5" },
  { side: "b", weight: 3, moves: "e4 c6 d4 d5 e5 Bf5 c3 e6 Be3 Qb6 Qb3 Nd7" },
  { side: "b", weight: 3, moves: "e4 c6 d4 d5 e5 Bf5 c4 e6 Nc3 Ne7" },
  { side: "b", weight: 2, moves: "e4 c6 d4 d5 e5 c5 {Caro-Kann, Advance, Botvinnik-Carls} dxc5 e6 Be3 Nd7 Nf3 Bxc5" },
  { side: "b", weight: 2, moves: "e4 c6 d4 d5 e5 c5 Nf3 cxd4 Nxd4 Nc6" },
  { side: "b", weight: 2, moves: "e4 c6 d4 d5 e5 c5 c3 Nc6 Nf3 Bg4" },
  // Classical and Karpov: 3.Nc3 (or Nd2) dxe4 4.Nxe4
  { side: "b", weight: 3, moves: "e4 c6 d4 d5 Nc3 dxe4 Nxe4 Bf5 {Caro-Kann, Classical} Ng3 Bg6 h4 h6 Nf3 Nd7 h5 Bh7 Bd3 Bxd3 Qxd3 e6" },
  { side: "b", weight: 3, moves: "e4 c6 d4 d5 Nd2 dxe4 Nxe4 Bf5 Ng3 Bg6 Nf3 Nd7 Bd3 e6 O-O Ngf6" },
  { side: "b", weight: 2, moves: "e4 c6 d4 d5 Nc3 dxe4 Nxe4 Nd7 {Caro-Kann, Karpov} Nf3 Ngf6 Nxf6+ Nxf6 Bc4 Bf5" },
  { side: "b", weight: 2, moves: "e4 c6 d4 d5 Nc3 dxe4 Nxe4 Nd7 Ng5 Ngf6 Bd3 e6 N1f3 Bd6 Qe2 h6 Ne4 Nxe4 Qxe4" },
  { side: "b", weight: 2, moves: "e4 c6 d4 d5 Nc3 dxe4 Nxe4 Nd7 Bc4 Ngf6 Ng5 e6" },
  // Exchange and Panov: 3.exd5
  { side: "b", weight: 3, moves: "e4 c6 d4 d5 exd5 cxd5 {Caro-Kann, Exchange} Bd3 Nc6 c3 Nf6 Bf4 Bg4 Qb3 Qd7" },
  { side: "b", weight: 3, moves: "e4 c6 d4 d5 exd5 cxd5 Nf3 Nc6 Bb5 e6" },
  { side: "b", weight: 3, moves: "e4 c6 d4 d5 exd5 cxd5 c4 {Caro-Kann, Panov Attack} Nf6 Nc3 e6 Nf3 Bb4 cxd5 Nxd5 Bd2 Nc6" },
  { side: "b", weight: 3, moves: "e4 c6 d4 d5 exd5 cxd5 c4 Nf6 Nc3 Nc6 Bg5 e6" },
  // Two Knights and Fantasy
  { side: "b", weight: 3, moves: "e4 c6 Nc3 d5 Nf3 {Caro-Kann, Two Knights} Bg4 h3 Bxf3 Qxf3 e6 d3 Nf6" },
  { side: "b", weight: 3, moves: "e4 c6 Nf3 d5 Nc3 Bg4 d4 e6 h3 Bxf3 Qxf3" },
  { side: "b", weight: 3, moves: "e4 c6 d4 d5 f3 {Caro-Kann, Fantasy} e6 Nc3 Bb4 Bf4 Ne7" },
  // Quieter tries
  { side: "b", weight: 3, moves: "e4 c6 d3 d5 Nd2 {Caro-Kann, King's Indian Attack} e5 Ngf3 Bd6 g3 Nf6" },
  { side: "b", weight: 3, moves: "e4 c6 c4 {Caro-Kann, Accelerated Panov} d5 exd5 cxd5 cxd5 Nf6" },
  { side: "b", weight: 3, moves: "e4 c6 Bc4 {Caro-Kann, Hillbilly Attack} d5 exd5 cxd5 Bb3 Nf6" },
  { side: "b", weight: 3, moves: "e4 c6 Nf3 d5 exd5 cxd5 d4 Nc6" },
  { side: "b", weight: 3, moves: "e4 c6 Nf3 d5 e5 Bf5 d4 e6" },
  { side: "b", weight: 3, moves: "e4 c6 f4 d5 e5 Bf5 Nf3 e6" },
];

const SLAV: OpeningLine[] = [
  { side: "b", weight: 3, moves: "d4 {Queen's Pawn Opening} d5 c4 {Queen's Gambit} c6 {Slav Defence} Nf3 Nf6 Nc3 dxc4 a4 Bf5 e3 e6 Bxc4 Bb4 O-O O-O" },
  { side: "b", weight: 2, moves: "d4 d5 c4 c6 Nf3 Nf6 Nc3 e6 {Semi-Slav Defence} e3 Nbd7 Bd3 dxc4 Bxc4 b5 Bd3 Bb7" },
  { side: "b", weight: 2, moves: "d4 d5 c4 c6 Nf3 Nf6 Nc3 e6 Bg5 h6 Bxf6 Qxf6 e3 Nd7" },
  { side: "b", weight: 3, moves: "d4 d5 c4 c6 Nc3 Nf6 e3 Bf5 Nf3 e6" },
  { side: "b", weight: 3, moves: "d4 d5 c4 c6 Nf3 Nf6 e3 Bf5 Nc3 e6 Nh4 Bg6" },
  { side: "b", weight: 3, moves: "d4 d5 c4 c6 cxd5 cxd5 {Slav Defence, Exchange} Nc3 Nf6 Bf4 Nc6 e3 Bf5" },
  { side: "b", weight: 3, moves: "d4 d5 Nf3 Nf6 Bf4 c5 {London System} e3 Nc6 c3 e6 Nbd2 Bd6 Bg3 O-O" },
  { side: "b", weight: 3, moves: "d4 d5 Bf4 {London System} c5 e3 Nc6 c3 Nf6 Nd2 e6 Ngf3 Bd6" },
  { side: "b", weight: 3, moves: "d4 d5 Nf3 Nf6 c4 c6" },
  { side: "b", weight: 3, moves: "d4 d5 Nf3 Nf6 e3 Bf5 Bd3 e6" },
  { side: "b", weight: 3, moves: "d4 d5 e3 Nf6 Bd3 c6 f4 Bg4" },
  { side: "b", weight: 3, moves: "d4 d5 Nc3 Nf6 Bf4 {Jobava London} c6 e3 Bf5" },
  { side: "b", weight: 3, moves: "d4 d5 e4 {Blackmar-Diemer Gambit} c6" },
  { side: "b", weight: 3, moves: "c4 {English Opening} c6 e4 d5 exd5 cxd5 d4 Nf6 Nc3 e6" },
  { side: "b", weight: 3, moves: "c4 c6 Nf3 d5 g3 Nf6 Bg2 dxc4" },
  { side: "b", weight: 3, moves: "c4 c6 Nc3 d5 d4 Nf6" },
  { side: "b", weight: 3, moves: "c4 c6 g3 d5 Bg2 Nf6 Nf3 dxc4" },
  { side: "b", weight: 3, moves: "c4 c6 d4 d5" },
  { side: "b", weight: 3, moves: "Nf3 {Réti Opening} d5 g3 c6 Bg2 Bg4 O-O Nd7 d3 Ngf6" },
  { side: "b", weight: 3, moves: "Nf3 d5 c4 c6 b3 Nf6 g3 Bf5 Bg2 e6" },
  { side: "b", weight: 3, moves: "Nf3 d5 d4 Nf6" },
  { side: "b", weight: 3, moves: "g3 d5 Bg2 Nf6 Nf3 c6" },
  { side: "b", weight: 3, moves: "b3 {Larsen's Opening} d5 Bb2 Bf5 e3 e6 Nf3 Nf6" },
  { side: "b", weight: 3, moves: "f4 {Bird's Opening} d5 Nf3 Nf6 e3 Bg4" },
  { side: "b", weight: 3, moves: "Nc3 d5 e4 dxe4 Nxe4 Nd7" },
];

export const OPENINGS: OpeningLine[] = [...LONDON, ...OTHER_WHITE, ...CARO_KANN, ...SLAV];

/** The London (White) and Caro-Kann / Slav (Black) set-ups he aims for once you leave the book. */
export const HABITS: Record<Color, { until: number; moves: string[] }> = {
  w: { until: 9, moves: ["d2d4", "c1f4", "e2e3", "g1f3", "c2c3", "f1d3", "b1d2", "e1g1", "h2h3"] },
  b: { until: 8, moves: ["c7c6", "d7d5", "c8f5", "e7e6", "g8f6", "b8d7", "e8g8"] },
};
