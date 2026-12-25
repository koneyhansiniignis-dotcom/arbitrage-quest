import { START_MONEY } from "./battle.js";

const fmt = (value) => Number(value).toFixed(2);

export function explainBattle({ battle, market, words }) {
  const name = words?.name || "you";
  const currencies = market?.analysis?.currencies || battle?.currencies || [];
  const loop = market?.analysis?.loop;
  const playerLoop = battle?.found?.at(-1) || (battle?.lastAttempt?.length ? battle.lastAttempt.join(" → ") : null);
  const ownTrade = battle?.lastAttemptTrades?.at(-1);
  const sampleEdge = ownTrade
    ? `${ownTrade.from} → ${ownTrade.to}`
    : loop?.route?.length > 1 ? `${loop.route[0]} → ${loop.route[1]}` : "USD → EUR";
  const rateLine = ownTrade
    ? `Your quote ${ownTrade.from} → ${ownTrade.to} was ${ownTrade.rate}; its weight is −ln(${ownTrade.rate}) ≈ ${(-Math.log(ownTrade.rate)).toFixed(4)}. The amount moved from ${fmt(ownTrade.before)} to ${fmt(ownTrade.after)}.`
    : loop
    ? `A rate of 1.05 has weight −ln(1.05) ≈ ${(-Math.log(1.05)).toFixed(4)}. Negative weights pull the costs down.`
    : `A fair rate near 1 has weight −ln(rate) near 0. Costs settle and stop moving.`;

  const playerBit = playerLoop
    ? `Your own closed chain ${playerLoop} is one walk on that graph.`
    : battle?.found?.length
    ? `You closed ${battle.found.join(" · ")}. Each closed walk is a cycle on the graph.`
    : `You did not close a profitable cycle this time, but the graph was still there.`;

  return [
    `Nodes are currencies. Tonight the nodes were ${currencies.join(", ") || "the four desk coins"}.`,
    `Edges are quotes: one directed rate from a source node to a target node. ${sampleEdge} is an edge.`,
    `A loop makes money when the product of its rates is greater than 1. Starting from ${START_MONEY}, that product is the money you bring home.`,
    `Taking w = −ln(rate) turns a product into a sum. Profit then means the sum of weights is negative — a negative cycle. ${rateLine}`,
    `Bellman-Ford sets every cost to 0, then relaxes every edge once per node. If a cost still falls after ${Math.max(currencies.length, 4)} passes, a negative cycle exists, and the came-from links rebuild the loop${loop ? `: ${loop.route.join(" → ")}` : ""}.`,
    `${playerBit} ${name}, that is the same arithmetic the night desk uses, written as a fight.`,
  ];
}
