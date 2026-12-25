export const START_MONEY = 1000;
export const MAX_TRADES = 4;
export const FAIL_DAMAGE = 34;
export const XP_CALM_READ = 70;

export function rateLookup(rates) {
  const table = {};
  rates.forEach((item) => {
    table[`${item.source}>${item.target}`] = item.rate;
  });
  return table;
}

export function createBattle(analysis, rates) {
  const best = analysis.other_paths.find((path) => path.profitable) || null;
  const start = best ? best.route[0] : analysis.currencies[0];

  return {
    rates: rateLookup(rates),
    currencies: analysis.currencies,
    start,
    current: start,
    money: START_MONEY,
    trades: [],
    tradesLog: [],
    isGlitch: Boolean(best),
    bestMultiplier: best ? best.multiplier : 1,
    enemyHp: 100,
    playerHp: 100,
    oracleUsed: false,
    logLens: false,
    attempts: 0,
    found: [],
    lastAttempt: [],
    lastAttemptTrades: [],
  };
}

export function availableMoves(battle) {
  const mustGoHome = battle.trades.length >= MAX_TRADES - 1;
  return battle.currencies
    .filter((code) => code !== battle.current)
    .filter((code) => battle.rates[`${battle.current}>${code}`] !== undefined)
    .filter((code) => !mustGoHome || code === battle.start)
    .map((code) => {
      const rate = battle.rates[`${battle.current}>${code}`];
      return { to: code, rate, weight: -Math.log(rate) };
    });
}

function resolveStrike(battle) {
  const ratio = battle.money / START_MONEY;
  const route = [battle.start, ...battle.trades.map((trade) => trade.to)];
  const attempts = battle.attempts + 1;
  const reset = { ...battle, current: battle.start, money: START_MONEY, trades: [], attempts, lastAttempt: route, lastAttemptTrades: battle.trades };

  if (battle.isGlitch && ratio > 1 + 1e-9) {
    const span = Math.max(battle.bestMultiplier - 1, 1e-9);
    const damage = Math.min(100, Math.max(1, Math.round(((ratio - 1) / span) * 100)));
    const enemyHp = Math.max(0, battle.enemyHp - damage);
    const text = route.join(" → ");
    const found = battle.found.includes(text) ? battle.found : [...battle.found, text];
    return {
      battle: { ...reset, enemyHp, found },
      outcome: { type: "hit", damage, ratio, route, final: battle.money, won: enemyHp === 0 },
    };
  }

  const playerHp = Math.max(0, battle.playerHp - FAIL_DAMAGE);
  return {
    battle: { ...reset, playerHp },
    outcome: { type: "miss", ratio, route, final: battle.money, lost: playerHp === 0 },
  };
}

export function makeTrade(battle, to) {
  const rate = battle.rates[`${battle.current}>${to}`];
  const next = {
    ...battle,
    current: to,
    money: battle.money * rate,
    trades: [...battle.trades, { from: battle.current, to, rate }],
    tradesLog: [...(battle.tradesLog || []), { from: battle.current, to, rate, before: battle.money, after: battle.money * rate }],
  };

  if (to !== battle.start) return { battle: next, outcome: { type: "trade" } };
  return resolveStrike(next);
}

export function xpForWin(battle) {
  return 50 + (battle.oracleUsed ? 0 : 20) + Math.round(battle.playerHp / 5);
}
