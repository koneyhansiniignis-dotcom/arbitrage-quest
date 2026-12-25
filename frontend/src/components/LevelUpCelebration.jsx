import { useEffect, useState } from "react";
import { prefersStill } from "../game/motion.js";
import { sfx } from "../game/sfx.js";

const TITLES = [
  "Apprentice",
  "Trader",
  "Strategist",
  "Arbitrageur",
  "Master of the Loop",
];

export function titleForLevel(level) {
  return TITLES[Math.min(TITLES.length - 1, Math.max(0, level - 1))];
}

export default function LevelUpCelebration({ level, stars = 3, isBoss = false, onDone }) {
  const [step, setStep] = useState(prefersStill() ? 7 : 1);

  useEffect(() => {
    if (prefersStill()) return undefined;
    const timers = [
      setTimeout(() => { setStep(2); sfx.confirm(); }, 450),
      setTimeout(() => setStep(3), 1000),
      setTimeout(() => { setStep(4); sfx.select(); }, 1600),
      setTimeout(() => setStep(5), 2200),
      setTimeout(() => { setStep(6); sfx.confirm(); }, 2800),
      setTimeout(() => setStep(7), 3400),
    ];
    return () => timers.forEach(clearTimeout);
  }, []);

  return (
    <div className="levelup-overlay" role="dialog" aria-label="Level Up Celebration">
      <div className={`levelup-glow ${step >= 1 ? "is-on" : ""}`} aria-hidden="true" />
      <div className="levelup-card panel">
        <div className={`levelup-coin ${step >= 2 ? "is-leaping" : ""} ${step >= 3 ? "is-evolved" : ""}`}>
          <span>$</span>
        </div>

        <div className={`levelup-silk ${step >= 4 ? "is-open" : ""}`}>
          <p className="eyebrow">{isBoss ? "Boss Defeated" : "Level Up"}</p>
          <h2>Level {level}</h2>
          <p className="levelup-title">{titleForLevel(level)}</p>
        </div>

        <div className={`levelup-xp ${step >= 5 ? "is-full" : ""}`}>
          <div className="levelup-xp-fill" />
        </div>

        <div className="levelup-stars">
          {Array.from({ length: Math.max(1, stars) }, (_, idx) => (
            <span key={idx} className={`levelup-star ${step >= 6 ? "is-dropped" : ""}`} style={{ transitionDelay: `${idx * 140}ms` }}>
              ★
            </span>
          ))}
        </div>

        <div className={`levelup-rewards ${step >= 7 ? "is-flipped" : ""}`}>
          <div className="reward-card">
            <small>Power-Up</small>
            <strong>Freeze 8s</strong>
          </div>
          <div className="reward-card">
            <small>Ability</small>
            <strong>Spy Report</strong>
          </div>
        </div>

        <button type="button" className="button" onClick={onDone} style={{ marginTop: 14 }}>
          Continue
        </button>
      </div>
    </div>
  );
}
