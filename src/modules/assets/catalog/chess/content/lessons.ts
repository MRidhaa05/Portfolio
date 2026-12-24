/**
 * "Learn the rules": short lessons on the same board. Edit freely.
 *  - `fen` sets up the board. You always play the side to move.
 *  - `stars` = squares to visit. `goal` = what a move must do to finish the step.
 *  - `reply` = the move he makes first (e.g. the pawn push before en passant).
 *  - `ask` = a question with buttons instead of a move.
 */
export type LessonGoal = "capture" | "check" | "escape" | "mate" | "castle" | "enPassant" | "promote";

export interface LessonStep {
  text: string;
  fen: string;
  stars?: string[];
  goal?: LessonGoal;
  /** For `capture`: the piece to take. */
  take?: string;
  /** Said when a legal move doesn't do what was asked. */
  retry?: string;
  reply?: string;
  ask?: { options: string[]; answer: number; why: string };
  /** Said once it's done. */
  done: string;
}
export interface Lesson {
  id: string;
  title: string;
  steps: LessonStep[];
}

export const LESSONS: Lesson[] = [
  {
    id: "pawn",
    title: "The pawn",
    steps: [
      { text: "Pawns move straight ahead, one square. From their starting square they may go two. Walk this one to the star.", fen: "8/8/8/8/8/8/4P3/8 w - - 0 1", stars: ["e5"], done: "Pawns never move backwards, so think before you push." },
      { text: "Pawns capture diagonally, one square ahead. Take the knight.", fen: "8/8/8/3n4/4P3/8/8/8 w - - 0 1", goal: "capture", retry: "Straight ahead is for moving. Capture on the diagonal.", done: "Forward to move, diagonal to capture." },
    ],
  },
  { id: "rook", title: "The rook", steps: [{ text: "Rooks slide in straight lines, as far as you like. Collect both stars.", fen: "8/8/8/8/8/8/8/R7 w - - 0 1", stars: ["a6", "g6"], done: "Rooks love open files." }] },
  { id: "bishop", title: "The bishop", steps: [{ text: "Bishops slide diagonally, so each one stays on its colour for the whole game. Collect both stars.", fen: "8/8/8/8/8/8/8/2B5 w - - 0 1", stars: ["g5", "d8"], done: "One bishop for light squares, one for dark." }] },
  { id: "queen", title: "The queen", steps: [{ text: "The queen moves like a rook and a bishop together. Collect the stars.", fen: "8/8/8/8/8/8/8/3Q4 w - - 0 1", stars: ["d5", "g8", "a8"], done: "The strongest piece. Don't lose her." }] },
  { id: "knight", title: "The knight", steps: [{ text: "Knights jump in an L: two squares one way, one square to the side. Nothing blocks them. Collect the stars.", fen: "8/8/8/8/8/2PP4/2P1P3/3N4 w - - 0 1", stars: ["f2", "e4", "f6"], done: "The only piece that jumps over others." }] },
  { id: "king", title: "The king", steps: [{ text: "The king moves one square in any direction, but never onto a square an enemy piece attacks. Reach the star.", fen: "8/8/8/3r4/8/8/8/4K3 w - - 0 1", stars: ["f3"], done: "Lose the king and you lose the game." }] },
  {
    id: "capture",
    title: "Capturing",
    steps: [{ text: "Move onto an enemy piece to capture it. Only one of these is free: find it.", fen: "4k3/8/2p5/3p4/6n1/8/8/3QK3 w - - 0 1", goal: "capture", take: "g4", retry: "That one is protected, or not a capture. Look again.", done: "Before you take, check what takes back." }],
  },
  {
    id: "check",
    title: "Check",
    steps: [
      { text: "Attacking the king is called check. Give check with the rook.", fen: "4k3/8/8/8/8/8/8/R5K1 w - - 0 1", goal: "check", retry: "The king isn't attacked yet.", done: "Check! Now Black has to deal with it." },
      { text: "Now your king is in check. Move away, block, or capture the attacker. Any one of these will do.", fen: "4r1k1/8/8/8/8/8/3P1PPP/3QK2R w - - 0 1", goal: "escape", done: "You can never leave your king in check." },
    ],
  },
  {
    id: "mate",
    title: "Checkmate",
    steps: [
      { text: "Check with no way out is checkmate, and wins the game. Mate in one with the rook.", fen: "6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1", goal: "mate", retry: "Not mate yet. Look at the back rank.", done: "The king's own pawns shut him in." },
      { text: "Queen and king together. Find the mate.", fen: "6k1/8/6K1/8/8/8/8/1Q6 w - - 0 1", goal: "mate", retry: "He can still get out of that.", done: "Checkmate." },
    ],
  },
  {
    id: "stalemate",
    title: "Stalemate",
    steps: [
      { text: "It's Black's move. The king isn't in check, but every square around it is covered and Black has nothing else to move. What is this?", fen: "k7/2Q5/1K6/8/8/8/8/8 b - - 0 1", ask: { options: ["Checkmate, White wins", "Stalemate, a draw"], answer: 1, why: "He's not in check, so it isn't mate. No legal moves without check is a draw." }, done: "When you're winning, always leave the other side a move." },
    ],
  },
  {
    id: "castling",
    title: "Castling",
    steps: [
      { text: "Once a game the king may go two squares towards a rook, and the rook hops over. Neither may have moved, and nothing may stand between. Castle: move the king two squares.", fen: "4k3/8/8/8/8/8/5PPP/4K2R w K - 0 1", goal: "castle", retry: "Move the king two squares towards the rook.", done: "King safe, rook in the game, all in one move." },
      { text: "You can't castle out of check, into check, or across an attacked square. Here one side is covered. Castle on the other.", fen: "3r2k1/8/8/8/8/8/4PPPP/R3K2R w KQ - 0 1", goal: "castle", retry: "Castle, please: the king goes two squares.", done: "The rook on d8 covers d1, so only the king's side works." },
    ],
  },
  {
    id: "en-passant",
    title: "En passant",
    steps: [{ text: "Black's pawn has just jumped two squares and landed beside yours. For one move only, you may take it as if it had gone just one.", fen: "4k3/3p4/8/4P3/8/8/8/4K3 b - - 0 1", reply: "d5", goal: "enPassant", retry: "Go diagonally, onto the square it skipped.", done: "En passant, “in passing”. Wait a move and the chance is gone." }],
  },
  {
    id: "promotion",
    title: "Promotion",
    steps: [{ text: "A pawn that reaches the far side becomes a queen, rook, bishop or knight. Push it.", fen: "8/4P3/8/8/8/2k5/8/6K1 w - - 0 1", goal: "promote", done: "Nearly always a queen, but the choice is yours." }],
  },
  {
    id: "draws",
    title: "Draws",
    steps: [
      { text: "Not every game has a winner. It's also a draw if the same position comes up three times, if fifty moves pass with no capture or pawn move, or if nobody has enough left to mate. Can White win this one?", fen: "4k3/8/8/8/8/8/8/2B1K3 w - - 0 1", ask: { options: ["Yes, with care", "No, it's a draw"], answer: 1, why: "A king and one bishop can never give mate." }, done: "That's every rule. Fancy a game?" },
    ],
  },
];
