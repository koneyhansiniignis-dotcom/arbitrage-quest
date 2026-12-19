import { useState } from "react";
import TitleScene from "./scenes/TitleScene.jsx";
import TitleScreen from "./screens/TitleScreen.jsx";
import IntroScreen from "./screens/IntroScreen.jsx";
import MapScreen from "./screens/MapScreen.jsx";
import BattleScreen from "./screens/BattleScreen.jsx";
import ResultScreen from "./screens/ResultScreen.jsx";
import CoinDex from "./components/CoinDex.jsx";
import { ROUTES } from "./game/creatures.js";
import { XP_CALM_READ, xpForWin } from "./game/battle.js";
import { EMPTY_SAVE, levelFromXp, loadSave, writeSave } from "./game/store.js";
import { setMuted } from "./game/sfx.js";

export default function App() {
  const [screen, setScreen] = useState("title");
  const [save, setSave] = useState(() => loadSave());
  const [route, setRoute] = useState(ROUTES[0]);
  const [battleId, setBattleId] = useState(0);
  const [report, setReport] = useState(null);
  const [dexOpen, setDexOpen] = useState(false);
  const [muted, setMutedState] = useState(false);

  function updateSave(next) {
    setSave(next);
    writeSave(next);
  }

  function toggleMute() {
    setMuted(!muted);
    setMutedState(!muted);
  }

  function handleIntroDone(answers) {
    const { name, ...words } = answers;
    updateSave({ ...EMPTY_SAVE, name: name || "Trader", words: { name: name || "Trader", ...words } });
    setScreen("map");
  }

  function handleEnter(chosen) {
    setRoute(chosen);
    setBattleId((value) => value + 1);
    setScreen("battle");
  }

  function handleFinish({ result, battle, market }) {
    const index = ROUTES.indexOf(route);
    const cleared = result === "win";
    let gained = 0;
    if (cleared) gained = battle.isGlitch ? xpForWin(battle) : XP_CALM_READ;
    else if (result === "lose") gained = 10;

    const totalXp = save.xp + gained;
    const newBadge = cleared && !save.badges.includes(route.badge) ? route.badge : null;
    const unlocked = cleared ? Math.max(save.unlocked, Math.min(ROUTES.length, index + 2)) : save.unlocked;
    const unlockedRoute = unlocked > save.unlocked ? ROUTES[unlocked - 1].name : null;
    const loops = Array.from(new Set([...save.loops, ...battle.found]));

    setReport({
      result,
      route,
      gained,
      totalXp,
      level: levelFromXp(totalXp),
      leveledUp: levelFromXp(totalXp) > levelFromXp(save.xp),
      newBadge,
      unlockedRoute,
      battle,
      market,
    });

    updateSave({
      ...save,
      xp: totalXp,
      badges: newBadge ? [...save.badges, newBadge] : save.badges,
      unlocked,
      wins: save.wins + (cleared ? 1 : 0),
      loops,
    });
    setScreen("result");
  }

  const showTitleScene = screen === "title" || screen === "intro";

  return (
    <div className="stage">
      {showTitleScene && (
        <div className="scene-layer">
          <TitleScene />
        </div>
      )}

      <div className="screen" key={screen}>
        {screen === "title" && (
          <TitleScreen
            hasSave={Boolean(save)}
            onNew={() => setScreen("intro")}
            onContinue={() => setScreen("map")}
          />
        )}
        {screen === "intro" && <IntroScreen onDone={handleIntroDone} />}
        {screen === "map" && save && (
          <MapScreen save={save} onEnter={handleEnter} onDex={() => setDexOpen(true)} onTitle={() => setScreen("title")} />
        )}
        {screen === "battle" && save && (
          <BattleScreen key={battleId} route={route} save={save} onFinish={handleFinish} onExit={() => setScreen("map")} />
        )}
        {screen === "result" && report && save && (
          <ResultScreen report={report} save={save} onContinue={() => setScreen("map")} />
        )}
      </div>

      <div className="wipe" key={`wipe-${screen}`} aria-hidden="true" />

      <button className="mute" onClick={toggleMute} aria-label="toggle sound">
        {muted ? "SOUND OFF" : "SOUND ON"}
      </button>

      {dexOpen && save && <CoinDex save={save} onClose={() => setDexOpen(false)} />}
    </div>
  );
}
