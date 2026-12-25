export const POWERUPS = [
  { id: "freeze", label: "Freeze Timer", desc: "Pause the turn clock for 8 seconds." },
  { id: "lock", label: "Lock Rate", desc: "Prevent the Glitch from altering one rate." },
  { id: "reveal", label: "Reveal Trade", desc: "Highlight the next profitable leg." },
  { id: "undo", label: "Undo", desc: "Step back one trade without losing HP." },
  { id: "shield", label: "Shield", desc: "Block the next failed-loop damage." },
];

export function createLivingState(rates = []) {
  const firstPair = rates[0] ? `${rates[0].source}->${rates[0].target}` : "USD->EUR";
  const secondPair = rates[1] ? `${rates[1].source}->${rates[1].target}` : "EUR->INR";
  return {
    turn: "player", // player -> baron -> glitch
    round: 1,
    streak: 0,
    bankedScore: 0,
    roundPoints: 0,
    trapUsed: false,
    trappedPair: null,
    powerupsLeft: 2,
    shieldActive: false,
    lockedPair: null,
    baronIntent: `Baron Spread eyes ${firstPair}`,
    glitchIntent: `The Glitch prepares to nudge ${secondPair}`,
  };
}

export function decayRate(rate, factor = 0.992) {
  return Number((rate * factor).toFixed(5));
}

export function computeStreakMultiplier(streak) {
  if (streak <= 1) return 1;
  return Math.min(3, 1 + (streak - 1) * 0.25);
}

export function bankOrPush(state, choice) {
  if (choice === "bank") {
    return {
      ...state,
      bankedScore: state.bankedScore + state.roundPoints,
      roundPoints: 0,
    };
  }
  // Push: double roundPoints on next win, or lose roundPoints on miss
  return {
    ...state,
    roundPoints: state.roundPoints * 2,
  };
}

export function rewindTurn(history) {
  if (!history || history.length === 0) return null;
  const previous = history[history.length - 1];
  return {
    previous,
    remainingHistory: history.slice(0, -1),
  };
}

export const CONTRACTS = [
  { id: "three_trades", label: "Win using at most 3 trades", bonus: 150, check: (trades) => trades.length <= 3 },
  { id: "avoid_jpy", label: "Avoid JPY in your winning loop", bonus: 120, check: (trades) => !trades.some((t) => t.from === "JPY" || t.to === "JPY") },
  { id: "fast_finish", label: "Finish with 20+ seconds left", bonus: 180, check: (_trades, remaining) => remaining >= 20 },
];

export function pickContract(levelId) {
  const idx = levelId ? levelId.charCodeAt(0) % CONTRACTS.length : 0;
  return CONTRACTS[idx];
}

export function placePredictionBet(guessPair, actualPair, currentPoints) {
  return guessPair === actualPair ? currentPoints + 100 : Math.max(0, currentPoints - 25);
}

export function spyReveal(baronIntent, glitchIntent) {
  return `Spy Report — Next 2 moves: ${baronIntent} | ${glitchIntent}`;
}

export function bluffRival(targetPair) {
  return `Bluff planted on ${targetPair}: Baron Spread is lured away for 1 turn.`;
}
