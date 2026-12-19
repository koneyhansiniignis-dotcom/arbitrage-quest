import { useCallback, useState } from "react";
import MapScene from "../scenes/MapScene.jsx";
import { ROUTES } from "../game/creatures.js";
import { levelFromXp, xpIntoLevel } from "../game/store.js";
import { useKeys, useTypewriter } from "../game/hooks.js";
import { sfx } from "../game/sfx.js";
import HealthBar from "../components/HealthBar.jsx";

export default function MapScreen({ save, onEnter, onDex, onTitle }) {
  const unlocked = save.unlocked;
  const [selected, setSelected] = useState(Math.min(unlocked, ROUTES.length) - 1);
  const route = ROUTES[selected];
  const locked = selected >= unlocked;
  const { visible } = useTypewriter(locked ? "This route is sealed. Clear the route before it to unlock it." : route.blurb, 12);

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
  }, []);

  useKeys(
    useCallback(
      (event) => {
        if (event.key === "ArrowRight") choose(Math.min(ROUTES.length - 1, selected + 1));
        else if (event.key === "ArrowLeft") choose(Math.max(0, selected - 1));
        else if (event.key === "Enter") enter();
      },
      [selected, choose, enter]
    )
  );

  return (
    <>
      <div className="scene-layer">
        <MapScene routes={ROUTES} unlocked={unlocked} selected={selected} onSelect={choose} />
      </div>
      <div className="hud">
        <div className="trainer panel">
          <p className="trainer-name">
            {save.name || "Trader"} <span>Lv {levelFromXp(save.xp)}</span>
          </p>
          <HealthBar label="XP" value={xpIntoLevel(save.xp)} />
          <p className="badges">{save.badges.length ? save.badges.join(" · ") : "No badges yet"}</p>
        </div>

        <div className="top-buttons">
          <button className="button button-quiet" onClick={onDex}>
            Coin-dex
          </button>
          <button className="button button-quiet" onClick={onTitle}>
            Title
          </button>
        </div>

        <div className="bottom-bar">
          <div className="dialogue">
            <span className="speaker">{route.name}</span>
            <p>{visible}</p>
          </div>
          <div className="panel route-panel">
            <p className="muted">Arrow keys to choose</p>
            <button className="button" onClick={enter} disabled={locked}>
              {locked ? "SEALED" : "ENTER ROUTE"}
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
