import { useEffect, useState } from "react";
import ResultScene from "../scenes/ResultScene.jsx";
import { writeStory } from "../api.js";
import { sfx } from "../game/sfx.js";
import { xpIntoLevel } from "../game/store.js";
import HealthBar from "../components/HealthBar.jsx";

const TITLES = {
  win: "Route cleared!",
  lose: "You blacked out",
  ran: "Got away",
};

export default function ResultScreen({ report, save, onContinue }) {
  const [story, setStory] = useState("");
  const won = report.result === "win";

  useEffect(() => {
    if (won) sfx.win();
    else sfx.lose();
    if (report.leveledUp) setTimeout(() => sfx.level(), 900);
  }, []);

  useEffect(() => {
    if (!won) return undefined;
    let cancelled = false;
    writeStory(report.market.rates, 1000, save.words)
      .then((data) => {
        if (!cancelled) setStory(data.story);
      })
      .catch(() => {
        if (!cancelled) setStory("The story could not be written right now, but your win still counts.");
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const loops = report.battle ? report.battle.found : [];

  return (
    <>
      <div className="scene-layer">
        <ResultScene code={report.battle ? report.battle.start : "USD"} won={won} />
      </div>
      <div className="hud result-hud">
        <div className="result-card panel">
          <div className={won ? "stamp stamp-hot" : "stamp stamp-fair"}>{TITLES[report.result] || "Finished"}</div>
          <h2>{report.route.name}</h2>

          <div className="xp-row">
            <span>+{report.gained} XP</span>
            <HealthBar label="XP" value={xpIntoLevel(report.totalXp)} />
            <span>Lv {report.level}</span>
          </div>

          {report.leveledUp && <p className="level-up">LEVEL UP! You are now level {report.level}.</p>}
          {report.newBadge && <p className="level-up">New badge: {report.newBadge}</p>}
          {report.unlockedRoute && <p className="level-up">A new route is open: {report.unlockedRoute}</p>}
          {loops.length > 0 && <p className="muted">Loops found: {loops.join(" · ")}</p>}

          {won && (
            <article className="story-paper">
              <pre>{story || "The professor is writing your story..."}</pre>
            </article>
          )}
          {!won && <p>{report.result === "lose" ? "Fees ate your capital this time. Try a different loop." : "The market will still be here tomorrow."}</p>}

          <button className="button" onClick={onContinue}>
            Back to the map
          </button>
        </div>
      </div>
    </>
  );
}
