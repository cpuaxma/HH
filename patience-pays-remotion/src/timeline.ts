// Scene cut points in frames (30fps). Transitions straddle each cut.
export const CUT = {
  left: 165, // 5.5s  zoom on the impatient trader
  right: 330, // 11s  whip to the patient trader
  payoff: 450, // 15s (same shot as `right`)
  score: 570, // 19s  the answer
  end: 660, // 22s  end card
  out: 750, // 25s
};

// Transition half-width in frames (outgoing and incoming overlap by 2*TR)
export const TR = 7;

/** n accelerating beats between frames a and b */
const accel = (n: number, a: number, b: number, k = 1.45) =>
  Array.from({length: n}, (_, i) => Math.round(a + (b - a) * (1 - Math.pow(1 - i / (n - 1), k))));

// Key beats (global frames), shared by picture and sound
export const BEAT = {
  // HOOK: the question lands on frame 1, the left counter races to 20 under it, then "1 TRADE"
  hookQ: 1,
  hookTrades: accel(20, 4, 30, 1.2),
  hookOne: 34,
  same1: 94,
  same2: 112,
  // LEFT
  leftCap1: CUT.left + 6,
  leftTrades: accel(20, CUT.left + 10, CUT.left + 112),
  bleedA: CUT.left + 26,
  bleedB: CUT.left + 118,
  leftCap2: CUT.left + 78,
  // RIGHT
  waited: CUT.right + 4,
  days: [CUT.right + 0, CUT.right + 13, CUT.right + 26, CUT.right + 39],
  lineCap: CUT.right + 50,
  touch: CUT.right + 80,
  buy: CUT.right + 94,
  countStart: CUT.payoff + 8,
  countEnd: CUT.payoff + 64,
  // ANSWER + END
  score1: CUT.score + 6,
  score2: CUT.score + 22,
  endTitle: CUT.end + 6,
  endDay: CUT.end + 28,
};

// Miran Gold version only: the outro follows the end card
export const MIRAN_OUTRO = {from: CUT.out, to: CUT.out + 135, logo: CUT.out + 2, button: CUT.out + 46}; // 25s -> 29.5s
