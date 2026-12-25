import { useEffect, useState } from "react";
import ResultScene from "../scenes/ResultScene.jsx";
import LevelUpCelebration from "../components/LevelUpCelebration.jsx";
import { writeStory } from "../api.js";
import { sfx } from "../game/sfx.js";
import { xpIntoLevel } from "../game/store.js";
import HealthBar from "../components/HealthBar.jsx";
import { explainBattle } from "../game/explain.js";
import { highlightStory } from "../game/flavor.js";

const TITLES = {
  win: "Route cleared!",
  lose: "You blacked out",
  ran: "Got away",
};

export default function ResultScreen({ report, save, leaderboard = [], onContinue }) {
  const [showCelebration, setShowCelebration] = useState(Boolean(report.leveledUp));
  const [story, setStory] = useState("");
  const won = report.result === "win";

  useEffect(() => {
    if (won) sfx.win();
    else sfx.lose();
    if (report.leveledUp) setTimeout(() => sfx.level(), 900);
  }, []);

  useEffect(() => {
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
  const storyParts = highlightStory(story, save.words);
  const explanation = explainBattle({ battle: report.battle, market: report.market, words: save.words });

  return (
    <>
      {showCelebration && (
        <LevelUpCelebration
          level={report.level}
          stars={report.starsEarned || 3}
          isBoss={Boolean(report.route?.isBoss)}
          onDone={() => setShowCelebration(false)}
        />
      )}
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

          <div className="match-scoreboard" aria-label="Match scores">
            <div><span>{save.name || "YOU"}</span><strong>{report.score ?? 0}</strong></div>
            <div><span>COMPUTER RIVAL</span><strong>{report.rivalScore ?? 0}</strong></div>
            <small>{report.durationSeconds ?? 0}s played · {report.score > report.rivalScore ? "You won the match" : "Rival leads this round"}</small>
          </div>
          {report.serverError && <p className="cloud-error" role="status">Match saved on this device only. Online score was not verified: {report.serverError}</p>}

          {report.leveledUp && <p className="level-up">LEVEL UP! You are now level {report.level}.</p>}
          {report.newBadge && <p className="level-up">New badge: {report.newBadge}</p>}
          {report.unlockedRoute && <p className="level-up">A new route is open: {report.unlockedRoute}</p>}
          {loops.length > 0 && <p className="muted">Loops found: {loops.join(" · ")}</p>}

          {!won && <p>{report.result === "lose" ? "Your capital ran out. Review the route, then try another chain." : "Time is up. The desk will still be here for another round."}</p>}
          <article className="story-paper arena-story">
            <h3>Night desk report</h3>
            <pre>{story ? storyParts.map((part, index) => <span className={part.hot ? "madlib-highlight" : ""} key={index}>{part.text}</span>) : "The professor is writing your story..."}</pre>
          </article>
          <section className="algorithm-notes">
            <h3>How the market graph decided</h3>
            {explanation.map((line, index) => <p key={index}>{line}</p>)}
          </section>

          <section className="result-leaderboard">
            <p className="eyebrow">Live Standings</p>
            {leaderboard.length > 0 ? (
              <ol className="leaderboard-list">
                {leaderboard.slice(0, 5).map((entry, idx) => (
                  <li key={entry.id || idx}>
                    <span>#{idx + 1} {entry.name || "Trader"}</span>
                    <small>{entry.route || "MATCH"}</small>
                    <strong>{entry.score}</strong>
                  </li>
                ))}
              </ol>
            ) : (
              <ol className="leaderboard-list">
                <li>
                  <span>#1 {save.name || "Trader"}</span>
                  <small>{report.route.id}</small>
                  <strong>{report.score ?? 0}</strong>
                </li>
                <li>
                  <span>#2 {report.route.rival || "Rival"}</span>
                  <small>{report.route.id}</small>
                  <strong>{report.rivalScore ?? 0}</strong>
                </li>
              </ol>
            )}
          </section>

          <button className="button" onClick={onContinue}>
            Back to the map
          </button>
        </div>
      </div>
    </>
  );
}
