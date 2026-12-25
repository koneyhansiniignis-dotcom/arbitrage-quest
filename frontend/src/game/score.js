export const MATCH_SECONDS = 90;
export const RIVAL_SECONDS = 78;
export const RIVAL_SCORE = Math.round((MATCH_SECONDS - RIVAL_SECONDS) * 10 + 400 + 100);

export function matchScore({ won, remaining, playerHp }) {
  const clock = Math.max(0, Math.min(MATCH_SECONDS, Number(remaining) || 0));
  const hp = Math.max(0, Math.min(100, Number(playerHp) || 0));
  if (!won) return Math.round(hp);
  return Math.round(clock * 10 + 400 + hp);
}

export const MAX_SCORE = MATCH_SECONDS * 10 + 400 + 100;
