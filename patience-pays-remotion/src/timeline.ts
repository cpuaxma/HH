// Scene cut points in frames (30fps). Transitions straddle each cut.
export const CUT = {
  split: 75, // 2.5s
  left: 210, // 7s
  right: 330, // 11s
  payoff: 450, // 15s (same shot as `right`, re-framed)
  score: 570, // 19s
  end: 660, // 22s
  out: 750, // 25s
};

// Transition half-width in frames (outgoing and incoming overlap by 2*TR)
export const TR = 7;

// Key beats (global frames) shared by picture and sound
export const BEAT = {
  hook1: 3,
  hook2: 27,
  // S2: twenty trades, accelerating
  trades: Array.from({length: 20}, (_, i) => {
    const u = i / 19;
    return Math.round(CUT.split + 10 + 112 * (1 - Math.pow(1 - u, 1.45)));
  }),
  bleed1: CUT.left + 8,
  bleed2: CUT.left + 22,
  setupTitle: CUT.right + 6,
  checks: [CUT.right + 46, CUT.right + 58, CUT.right + 70],
  buy: CUT.right + 92,
  payoffPunch: CUT.payoff + 2,
  countStart: CUT.payoff + 8,
  countEnd: CUT.payoff + 62,
  score1: CUT.score + 8,
  score2: CUT.score + 24,
  endTitle: CUT.end + 6,
  endDay: CUT.end + 28,
};
