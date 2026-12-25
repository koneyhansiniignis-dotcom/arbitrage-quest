import { useEffect, useState } from "react";
import Menu from "../components/Menu.jsx";
import { detect, getSample } from "../api.js";

const FALLBACK_TICKER =
  "USD/INR 83.41 · EUR/JPY 164.02 · night desk open · INR/USD 0.012 · JPY/EUR 0.0061 · ";

export default function TitleScreen({ hasSave, onNew, onContinue, onExplainer, user, cloudReady, leaderboard, cloudError, onSignIn, onSignUp, onSignOut }) {
  const items = [
    { label: "NEW GAME" },
    { label: "CONTINUE", disabled: !hasSave },
    { label: "WHAT IS ARBITRAGE?" },
  ];
  const [now, setNow] = useState(() => new Date());
  const [ticker, setTicker] = useState(FALLBACK_TICKER);
  const [loopProfit, setLoopProfit] = useState("LIVE");
  const [loopRoute, setLoopRoute] = useState(["USD", "JPY", "EUR", "USD"]);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authError, setAuthError] = useState("");
  const [authBusy, setAuthBusy] = useState(false);

  async function authenticate(action) {
    setAuthError("");
    setAuthBusy(true);
    try {
      await action(email.trim(), password);
      setPassword("");
    } catch (error) {
      setAuthError(error.message);
    } finally {
      setAuthBusy(false);
    }
  }

  useEffect(() => {
    const clock = setInterval(() => setNow(new Date()), 1000);

    async function refreshMarket() {
      try {
        const sample = await getSample("random");
        const analysis = await detect(sample.rates, 1000);
        const quotes = sample.rates.slice(0, 8).map((item) => `${item.source}/${item.target} ${item.rate}`).join(" · ");
        setTicker(`${quotes} · desk 03 market feed · `);
        setLoopProfit(analysis.loop ? `${analysis.loop.profit_percent >= 0 ? "+" : ""}${analysis.loop.profit_percent.toFixed(2)}%` : "NO LOOP");
        setLoopRoute(analysis.loop ? analysis.loop.route : ["NO", "LOOP", "FOUND"]);
      } catch {
        setTicker(FALLBACK_TICKER);
        setLoopProfit("OFFLINE");
        setLoopRoute(["NO", "FEED"]);
      }
    }

    refreshMarket();
    const market = setInterval(refreshMarket, 10000);
    return () => {
      clearInterval(clock);
      clearInterval(market);
    };
  }, []);

  const time = now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" });

  return (
    <div className="hud title-hud">
      <div className="ticker" aria-hidden="true">
        <span className="ticker-track">
          {ticker}
          {ticker}
        </span>
      </div>
      <div className="desk-tape tape-left" aria-hidden="true">QUOTATIONS LATE</div>
      <div className="desk-tape tape-right" aria-hidden="true">COFFEE COLD</div>
      <div className="desk-status-card" aria-hidden="true">
        <span>DESK 03</span>
        <strong>MARKETS OPEN</strong>
        <small>{time}</small>
      </div>
      <div className="loop-board" aria-hidden="true">
        <span className="loop-board-title">SUSPICIOUS LOOP</span>
        <div className="loop-board-route">
          {loopRoute.map((code, index) => (
            <span key={`${code}-${index}`}>
              {index > 0 && <i>→</i>}<b>{code}</b>
            </span>
          ))}
        </div>
        <strong>{loopProfit}</strong>
      </div>
      <div className="title-block">
        <p className="file-stamp">desk 3 · file 0047 · night shift</p>
        <p className="eyebrow">Bureau of Exchange, unofficial copy</p>
        <h1 className="title-logo">
          Arbitrage <em>Quest</em>
        </h1>
        <p className="tagline">You got the night desk. The prices do not add up. That is now your problem.</p>
      </div>
      <div className="title-menu panel">
        <Menu items={items} columns={1} onPick={(i) => (i === 0 ? onNew() : i === 1 ? onContinue() : onExplainer?.())} />
      </div>
      <p className="press">Arrows and Enter. Or click. The coins will keep spinning either way.</p>
    </div>
  );
}
