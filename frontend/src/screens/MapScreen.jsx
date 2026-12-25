import { useCallback, useState } from "react";
import MapScene from "../scenes/MapScene.jsx";
import { ROUTES } from "../game/creatures.js";
import { levelFromXp, xpIntoLevel } from "../game/store.js";
import { useKeys } from "../game/hooks.js";
import { sfx } from "../game/sfx.js";
import HealthBar from "../components/HealthBar.jsx";

export default function MapScreen({ save, onEnter, onDex, onExplainer, onExtras, onTitle }) {
  const unlocked = save.unlocked;
  const [selected, setSelected] = useState(Math.min(unlocked, ROUTES.length) - 1);
  const [cardOpen, setCardOpen] = useState(true);
  const route = ROUTES[selected];
  const locked = selected >= unlocked;
  const totalStars = Object.values(save.stars || {}).reduce((sum, val) => sum + (val || 0), 0);
  const routeStars = save.stars?.[route.id] || 0;

  const enter = useCallback(() => {
    if (locked) {
      sfx.hurt();
      return;
    }
    sfx.confirm();
    onEnter(route);
  }, [locked, onEnter, route]);

  const choose = useCallback((index) => {
    sfx.select();
    setSelected(index);
    setCardOpen(true);
  }, []);

  useKeys(
    useCallback(
      (event) => {
        if (event.key === "ArrowRight") choose(Math.min(ROUTES.length - 1, selected + 1));
        else if (event.key === "ArrowLeft") choose(Math.max(0, selected - 1));
        else if (event.key === "Enter") {
          if (!cardOpen) setCardOpen(true);
          else enter();
        } else if (event.key === "Escape") {
          setCardOpen(false);
        }
      },
      [selected, cardOpen, choose, enter]
    )
  );

  return (
    <>
      <div className="scene-layer">
        <MapScene routes={ROUTES} unlocked={unlocked} selected={selected} stars={save.stars || {}} onSelect={choose} />
      </div>
      <div className="hud">
        <div className="trainer panel">
          <p className="trainer-name">
            {save.name || "Trader"} <span>Lv {levelFromXp(save.xp)} · ★ {totalStars}</span>
          </p>
          <HealthBar label="XP" value={xpIntoLevel(save.xp)} />
        </div>

        <div className="top-buttons">
          <button className="button button-quiet" onClick={onExtras}>
            Guild & Modes
          </button>
          <button className="button button-quiet" onClick={onExplainer}>
            How Arbitrage Works
          </button>
          <button className="button button-quiet" onClick={onDex}>
            Coin-Dex
          </button>
          <button className="button button-quiet" onClick={onTitle}>
            Title
          </button>
        </div>

        {cardOpen && (
          <div className="bottom-bar">
            <div className="panel route-panel" style={{ maxWidth: 420, marginLeft: "auto", marginRight: "auto" }}>
              <p className="eyebrow">{route.region}</p>
              <h3 style={{ margin: "2px 0 6px" }}>{route.name}</h3>
              <p className="muted" style={{ margin: "0 0 6px" }}>
                <strong>New idea:</strong> {route.idea} · <strong>Opponent:</strong> {route.opponent}
              </p>
              <p className="muted" style={{ margin: "0 0 10px" }}>
                <strong>Stars:</strong> {routeStars > 0 ? "★".repeat(routeStars) : "0/3"} · <strong>Best score:</strong> {save.totalScore || 0}
              </p>
              <div className="row-actions">
                <button className="button ghost" onClick={() => setCardOpen(false)}>Close</button>
                <button className="button" onClick={enter} disabled={locked}>
                  {locked ? "SEALED" : "START"}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
