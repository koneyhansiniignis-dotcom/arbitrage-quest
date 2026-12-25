import { useEffect, useState } from "react";
import { detect } from "../api.js";

const MODES = [
  { id: "daily", name: "Daily Challenge", desc: "Shared daily 5-currency market for all players." },
  { id: "practice", name: "Practice Mode", desc: "Explore loops with no timer or HP penalty." },
  { id: "endless", name: "Endless Mode", desc: "Chain consecutive markets with rising difficulty." },
  { id: "two_player", name: "Two-Player", desc: "Pass-and-play loop race on one screen." },
  { id: "role_swap", name: "Role Swap (The Glitch)", desc: "Play as the Glitch and break profitable loops." },
  { id: "black_market", name: "Black Market", desc: "High-profit loops with hidden trading fees." },
  { id: "ghost_race", name: "Ghost Race", desc: "Race against your best recorded loop time." },
  { id: "live_duel", name: "Live Duel", desc: "Head-to-head real-time loop sprint." },
];

const COMPANIONS = [
  { code: "USD", name: "Dollarion", quote: "Watch the third leg—desks often lag there. (Probably.)" },
  { code: "EUR", name: "Euronyx", quote: "Steady spreads win the canyon. Or so I'm told." },
  { code: "INR", name: "Rupeeka", quote: "I'm fast, but check for hidden fees before leaping!" },
];

const RELICS = [
  { id: "lens", name: "Bellman's Lens", effect: "Highlights the best starting currency." },
  { id: "hourglass", name: "Amber Hourglass", effect: "+10 seconds on every level clock." },
  { id: "ledger", name: "Sovereign Ledger", effect: "+20% bonus score on 3-trade loops." },
];

export default function ExtrasHub({ save, onBack, onLaunchRoute }) {
  const [tab, setTab] = useState("modes");
  const [clubs, setClubs] = useState([]);
  const [joinedClub, setJoinedClub] = useState("");
  const [customPair, setCustomPair] = useState("USD->EUR:0.92, EUR->INR:90.2, INR->USD:0.0122");
  const [puzzleResult, setPuzzleResult] = useState(null);

  useEffect(() => {
    fetch("/api/clubs")
      .then((r) => (r.ok ? r.json() : { clubs: [] }))
      .then((d) => setClubs(d.clubs || []))
      .catch(() => setClubs([]));
  }, []);

  async function testPuzzle() {
    try {
      const rates = customPair.split(",").map((chunk) => {
        const [pair, val] = chunk.trim().split(":");
        const [source, target] = pair.trim().split("->");
        return { source: source.trim(), target: target.trim(), rate: parseFloat(val) };
      });
      const res = await detect(rates, 1000);
      setPuzzleResult(res);
    } catch {
      setPuzzleResult({ error: "Format: USD->EUR:0.92, EUR->INR:90.2, INR->USD:0.0122" });
    }
  }

  const totalStars = Object.values(save.stars || {}).reduce((s, v) => s + (v || 0), 0);

  return (
    <div className="hud center-hud">
      <div className="panel explainer-panel">
        <p className="eyebrow">Guild & Extras</p>
        <h2>Modes, Trophy Room & Builder</h2>

        <div className="explainer-tabs" role="tablist">
          {["modes", "companions", "trophies", "relics", "clubs", "builder"].map((t) => (
            <button
              key={t}
              type="button"
              role="tab"
              aria-selected={tab === t}
              className={`button ${tab === t ? "" : "ghost"}`}
              onClick={() => setTab(t)}
            >
              {t.charAt(0).toUpperCase() + t.slice(1)}
            </button>
          ))}
        </div>

        {tab === "modes" && (
          <div className="explainer-grid">
            {MODES.map((m) => (
              <div key={m.id} className="explainer-card">
                <h3>{m.name}</h3>
                <p>{m.desc}</p>
                <button
                  type="button"
                  className="button"
                  style={{ marginTop: 10 }}
                  onClick={() => onLaunchRoute?.(m.id)}
                >
                  Play
                </button>
              </div>
            ))}
          </div>
        )}

        {tab === "companions" && (
          <div className="explainer-grid">
            {COMPANIONS.map((c) => (
              <div key={c.code} className="explainer-card">
                <h3>{c.name} ({c.code})</h3>
                <p>"{c.quote}"</p>
              </div>
            ))}
          </div>
        )}

        {tab === "trophies" && (
          <div className="explainer-flow">
            <p><strong>Trader:</strong> {save.name || "Trader"} · <strong>Stars:</strong> {totalStars} · <strong>Wins:</strong> {save.wins || 0}</p>
            <p><strong>Badges:</strong> {save.badges?.length ? save.badges.join(" · ") : "None yet"}</p>
            <p><strong>Discovered Loops:</strong> {save.loops?.length ? save.loops.join(" | ") : "None yet"}</p>
          </div>
        )}

        {tab === "relics" && (
          <div className="explainer-grid">
            {RELICS.map((r) => (
              <div key={r.id} className="explainer-card">
                <h3>{r.name}</h3>
                <p>{r.effect}</p>
              </div>
            ))}
          </div>
        )}

        {tab === "clubs" && (
          <div className="explainer-grid">
            {clubs.map((c) => (
              <div key={c.id} className="explainer-card">
                <h3>{c.name}</h3>
                <p>{c.focus} · {c.members} traders</p>
                <button
                  type="button"
                  className="button"
                  style={{ marginTop: 8 }}
                  onClick={() => setJoinedClub(c.id)}
                >
                  {joinedClub === c.id ? "Joined" : "Join Club"}
                </button>
              </div>
            ))}
          </div>
        )}

        {tab === "builder" && (
          <div className="explainer-flow">
            <p className="muted">Enter directed rates (`SRC-&gt;TGT:RATE`, comma-separated) and test with Bellman-Ford:</p>
            <textarea
              rows={3}
              style={{ width: "100%", marginBottom: 10 }}
              value={customPair}
              onChange={(e) => setCustomPair(e.target.value)}
            />
            <button type="button" className="button" onClick={testPuzzle}>Test Puzzle</button>
            {puzzleResult && (
              <p style={{ marginTop: 10 }}>
                {puzzleResult.error
                  ? puzzleResult.error
                  : puzzleResult.arbitrage
                    ? `Profitable loop found: ${puzzleResult.loop.route.join(" → ")} (+${puzzleResult.loop.profit_percent}%)`
                    : "No profitable loop in this market."}
              </p>
            )}
          </div>
        )}

        <div className="row-actions" style={{ marginTop: 14 }}>
          <button type="button" className="button ghost" onClick={onBack}>Back to Map</button>
        </div>
      </div>
    </div>
  );
}
