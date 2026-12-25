const KEY = "arbitrage-quest-save-v1";

export const EMPTY_SAVE = {
  name: "",
  words: {},
  xp: 0,
  badges: [],
  loops: [],
  wins: 0,
  unlocked: 1,
  stars: {},
  totalScore: 0,
  bestTime: 0,
};

export function loadSave() {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? { ...EMPTY_SAVE, ...JSON.parse(raw) } : null;
  } catch {
    return null;
  }
}

export function writeSave(save) {
  try {
    localStorage.setItem(KEY, JSON.stringify(save));
  } catch {
    return;
  }
}

export const levelFromXp = (xp) => Math.floor(xp / 100) + 1;
export const xpIntoLevel = (xp) => xp % 100;
