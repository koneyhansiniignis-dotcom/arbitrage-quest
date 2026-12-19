import { CREATURES } from "../game/creatures.js";
import { levelFromXp } from "../game/store.js";
import CoinFace from "./CoinFace.jsx";

export default function CoinDex({ save, onClose }) {
  return (
    <div className="overlay" onClick={onClose}>
      <div className="sheet sheet-wide" onClick={(event) => event.stopPropagation()}>
        <h2>Coin-dex</h2>
        <p className="muted">
          {save.name || "Trader"} · Level {levelFromXp(save.xp)} · {save.xp} XP · {save.wins} wins
        </p>

        <div className="dex-grid">
          {Object.entries(CREATURES).map(([code, creature]) => (
            <article className="dex-card" key={code}>
              <CoinFace code={code} size={64} />
              <div>
                <h3>{creature.name}</h3>
                <p className="dex-code">
                  {code} · {creature.title}
                </p>
                <p>{creature.blurb}</p>
              </div>
            </article>
          ))}
        </div>

        <h3>Badges</h3>
        <p>{save.badges.length ? save.badges.join(" · ") : "None yet. Clear a route to earn one."}</p>

        <h3>Profitable loops you have found</h3>
        {save.loops.length ? (
          <ul className="loop-list">
            {save.loops.map((loop) => (
              <li key={loop}>{loop}</li>
            ))}
          </ul>
        ) : (
          <p>None yet. Strike with a loop that ends with more money than it started with.</p>
        )}

        <button className="button" onClick={onClose}>
          Close
        </button>
      </div>
    </div>
  );
}
