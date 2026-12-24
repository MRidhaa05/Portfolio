import type { Color } from "../lib/rules";

/**
 * Games to step through. `side` is the colour he moves by hand. Notes are keyed by the
 * move they belong to: "7w" is White's 7th move, "7b" Black's. A test plays every game
 * through the rules, so a typo in the moves can't slip in.
 */
export interface Replay {
  id: string;
  title: string;
  detail: string;
  side: Color;
  moves: string;
  notes: Record<string, string>;
}

export const FAMOUS_GAMES: Replay[] = [
  {
    id: "opera",
    title: "The Opera Game",
    detail: "Morphy v. Duke of Brunswick and Count Isouard, Paris 1858",
    side: "w",
    moves: "e4 e5 Nf3 d6 d4 Bg4 dxe5 Bxf3 Qxf3 dxe5 Bc4 Nf6 Qb3 Qe7 Nc3 c6 Bg5 b5 Nxb5 cxb5 Bxb5+ Nbd7 O-O-O Rd8 Rxd7 Rxd7 Rd1 Qe6 Bxd7+ Nxd7 Qb8+ Nxb8 Rd8#",
    notes: {
      "3b": "This pin costs Black time: he soon has to give the bishop up.",
      "7w": "One queen move, two threats: f7 and b7.",
      "9w": "Every White piece comes out with a purpose. Black's are still at home.",
      "10w": "A knight for two pawns and an open road to the king.",
      "12w": "Castling brings the rook into the attack in a single move.",
      "13w": "Giving up a rook to keep the pin.",
      "16w": "The queen too! Black has to take.",
      "17w": "Mate with the last two pieces. Nothing was wasted.",
    },
  },
  {
    id: "immortal",
    title: "The Immortal Game",
    detail: "Anderssen v. Kieseritzky, London 1851",
    side: "w",
    moves: "e4 e5 f4 exf4 Bc4 Qh4+ Kf1 b5 Bxb5 Nf6 Nf3 Qh6 d3 Nh5 Nh4 Qg5 Nf5 c6 g4 Nf6 Rg1 cxb5 h4 Qg6 h5 Qg5 Qf3 Ng8 Bxf4 Qf6 Nc3 Bc5 Nd5 Qxb2 Bd6 Bxg1 e5 Qxa1+ Ke2 Na6 Nxg7+ Kd8 Qf6+ Nxf6 Be7#",
    notes: {
      "2w": "The King's Gambit: a pawn for a fast attack.",
      "11w": "White lets the bishop go to chase the queen.",
      "17w": "Both knights are in. Who needs the b2 pawn?",
      "18w": "Offering both rooks at once.",
      "19w": "This pawn cuts Black's queen off from the defence.",
      "22w": "And now the queen.",
      "23w": "Mate with three minor pieces, while Black still has almost everything.",
    },
  },
  {
    id: "evergreen",
    title: "The Evergreen Game",
    detail: "Anderssen v. Dufresne, Berlin 1852",
    side: "w",
    moves: "e4 e5 Nf3 Nc6 Bc4 Bc5 b4 Bxb4 c3 Ba5 d4 exd4 O-O d3 Qb3 Qf6 e5 Qg6 Re1 Nge7 Ba3 b5 Qxb5 Rb8 Qa4 Bb6 Nbd2 Bb7 Ne4 Qf5 Bxd3 Qh5 Nf6+ gxf6 exf6 Rg8 Rad1 Qxf3 Rxe7+ Nxe7 Qxd7+ Kxd7 Bf5+ Ke8 Bd7+ Kf8 Bxe7#",
    notes: {
      "4w": "The Evans Gambit: a pawn to win time for the centre.",
      "17w": "A knight to tear open the king's cover.",
      "19w": "A calm move in the middle of a storm. The threats are hidden.",
      "20w": "It begins: rook first.",
      "21w": "Then the queen, and a double check decides it.",
      "24w": "Mate.",
    },
  },
  {
    id: "reti-tartakower",
    title: "Caro-Kann in 11 moves",
    detail: "Réti v. Tartakower, Vienna 1910",
    side: "b",
    moves: "e4 c6 d4 d5 Nc3 dxe4 Nxe4 Nf6 Qd3 e5 dxe5 Qa5+ Bd2 Qxe5 O-O-O Nxe4 Qd8+ Kxd8 Bg5+ Kc7 Bd8#",
    notes: {
      "1b": "The Caro-Kann, my own defence. This is how not to play it.",
      "5b": "Opening the centre with the king still on e8 is asking for trouble.",
      "8b": "Black grabs the knight and misses what comes next.",
      "9w": "A queen, to drag the king onto the d-file.",
      "10w": "Double check: the king has to move.",
      "11w": "Mate. Going to e8 loses to Rd8 as well.",
    },
  },
  {
    id: "century",
    title: "The Game of the Century",
    detail: "D. Byrne v. Fischer, New York 1956",
    side: "b",
    moves: "Nf3 Nf6 c4 g6 Nc3 Bg7 d4 O-O Bf4 d5 Qb3 dxc4 Qxc4 c6 e4 Nbd7 Rd1 Nb6 Qc5 Bg4 Bg5 Na4 Qa3 Nxc3 bxc3 Nxe4 Bxe7 Qb6 Bc4 Nxc3 Bc5 Rfe8+ Kf1 Be6 Bxb6 Bxc4+ Kg1 Ne2+ Kf1 Nxd4+ Kg1 Ne2+ Kf1 Nc3+ Kg1 axb6 Qb4 Ra4 Qxb6 Nxd1 h3 Rxa2 Kh2 Nxf2 Re1 Rxe1 Qd8+ Bf8 Nxe1 Bd5 Nf3 Ne4 Qb8 b5 h4 h5 Ne5 Kg7 Kg1 Bc5+ Kf1 Ng3+ Ke1 Bb4+ Kd1 Bb3+ Kc1 Ne2+ Kb1 Nc3+ Kc1 Rc2#",
    notes: {
      "11b": "Fischer was 13. This knight can't be taken without losing more.",
      "17b": "He leaves the queen to be taken.",
      "18b": "In return the bishop and knight chase the king back and forth, picking up pieces.",
      "25b": "A rook, two bishops and a pawn for the queen, and White's king is stuck.",
      "41b": "Mate, with every Black piece working together.",
    },
  },
];

export const OPENING_LESSONS: Replay[] = [
  {
    id: "london",
    title: "The London System",
    detail: "My first choice with White",
    side: "w",
    moves: "d4 d5 Bf4 Nf6 e3 e6 Nf3 Bd6 Bg3 O-O Bd3 c5 c3 Nc6 Nbd2 b6 Ne5",
    notes: {
      "1w": "Take space in the centre and open the bishop's diagonal.",
      "1b": "Black claims the other half of the centre.",
      "2w": "The London move: the bishop comes out before the pawns lock it in.",
      "2b": "A natural developing move.",
      "3w": "Now the pawns can form a triangle, with the bishop outside it.",
      "3b": "Black props up d5.",
      "4w": "The knight watches e5, the square this opening is all about.",
      "4b": "Black offers to swap off the good bishop.",
      "5w": "I keep it. If Black takes, my h-pawn recaptures and the rook gets an open file.",
      "5b": "King to safety.",
      "6w": "This bishop looks straight at h7.",
      "6b": "Black hits the centre from the side.",
      "7w": "The triangle is done: d4 is rock solid.",
      "7b": "More pressure on d4.",
      "8w": "The last knight supports both e4 and e5.",
      "8b": "Making room for the other bishop.",
      "9w": "The dream square. From here f4 and an attack on the king come naturally.",
    },
  },
  {
    id: "jobava",
    title: "The Jobava London",
    detail: "The sharper version, knight first",
    side: "w",
    moves: "d4 d5 Nc3 Nf6 Bf4 e6 Nb5 Na6 e3 Be7 Nf3 O-O",
    notes: {
      "1w": "Same start as the normal London.",
      "2w": "The difference: the knight goes to c3, in front of the c-pawn.",
      "3w": "Bishop and knight now both look at c7.",
      "4w": "A real threat: taking on c7 with check.",
      "4b": "Black has to defend with an awkward knight move.",
      "5w": "Calm development. The odd knight on a6 is worth something already.",
      "6w": "Next come Be2, castling, and c3 to bring the knight home.",
    },
  },
  {
    id: "caro-advance",
    title: "Caro-Kann: the Advance",
    detail: "When White pushes past",
    side: "b",
    moves: "e4 c6 d4 d5 e5 Bf5 Nf3 e6 Be2 c5 Be3 cxd4 Nxd4 Ne7",
    notes: {
      "1w": "White takes the centre.",
      "1b": "The Caro-Kann: a quiet move that prepares d5.",
      "2b": "Now I hit the centre, and can recapture with a pawn.",
      "3w": "White gains space but the pawn on e5 will need looking after.",
      "3b": "My bishop gets out first. That's what makes this better than the French.",
      "4b": "Only now this pawn moves: the bishop is already outside.",
      "5w": "Short's quiet system: castle, then expand.",
      "5b": "I strike at the base of the pawn chain.",
      "6w": "White holds d4.",
      "6b": "Trade, so White has to recapture with a piece.",
      "7w": "The knight goes for my bishop.",
      "7b": "The knight protects f5 and heads for c6 or g6. I'm solid and level.",
    },
  },
  {
    id: "caro-classical",
    title: "Caro-Kann: the Classical",
    detail: "Solid all the way through",
    side: "b",
    moves: "e4 c6 d4 d5 Nc3 dxe4 Nxe4 Bf5 Ng3 Bg6 h4 h6 Nf3 Nd7 h5 Bh7 Bd3 Bxd3 Qxd3 e6",
    notes: {
      "1b": "The Caro-Kann again.",
      "2b": "Challenge the centre straight away.",
      "3w": "White keeps the tension and develops.",
      "3b": "I give up the centre pawn to free my pieces.",
      "4b": "The bishop comes out and gains time on the knight.",
      "5w": "The knight chases it.",
      "5b": "One step back, still on a good diagonal.",
      "6w": "White wants to trap the bishop with h5.",
      "6b": "So I make a hole for it on h7.",
      "7b": "Stopping the white knight from landing on e5.",
      "8w": "White gains space on the kingside.",
      "9w": "White offers a trade.",
      "9b": "Fine by me: a pair of bishops off, less to attack with.",
      "10b": "No weak spots. Next come Ngf6, castling, and c5 when the time is right.",
    },
  },
];
