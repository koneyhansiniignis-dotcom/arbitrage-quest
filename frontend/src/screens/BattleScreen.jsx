import { useCallback, useEffect, useRef, useState } from "react";
import BattleScene from "../scenes/BattleScene.jsx";
import DialogueBox from "../components/DialogueBox.jsx";
import Menu from "../components/Menu.jsx";
import HealthBar from "../components/HealthBar.jsx";
import RateBook from "../components/RateBook.jsx";
import { detect, getSample } from "../api.js";
import { START_MONEY, MAX_TRADES, availableMoves, createBattle, makeTrade } from "../game/battle.js";
import { creatureFor } from "../game/creatures.js";
import { levelFromXp } from "../game/store.js";
import { sfx } from "../game/sfx.js";

const fmt = (value) => Number(value).toFixed(2);

export default function BattleScreen({ route, save, onFinish, onExit }) {
  const [market, setMarket] = useState(null);
  const [battle, setBattle] = useState(null);
  const [display, setDisplay] = useState({ enemyHp: 100, playerHp: 100 });
  const [phase, setPhase] = useState("loading");
  const [dialogue, setDialogue] = useState(null);
  const [cue, setCue] = useState({ id: 0, name: "idle" });
  const [error, setError] = useState("");
  const [rateBookOpen, setRateBookOpen] = useState(false);
  const counter = useRef(0);
  const battleRef = useRef(null);
  const marketRef = useRef(null);

  const fire = useCallback((name) => {
    counter.current += 1;
    setCue({ id: counter.current, name });
  }, []);

  const say = useCallback((lines, then) => {
    setDialogue({ id: Math.random(), lines, then });
  }, []);

  const update = useCallback((next) => {
    battleRef.current = next;
    setBattle(next);
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const sample = await getSample(route.mode);
        const analysis = await detect(sample.rates, START_MONEY);
        if (cancelled) return;
        const state = createBattle(analysis, sample.rates);
        const loaded = { rates: sample.rates, analysis };
        marketRef.current = loaded;
        setMarket(loaded);
        update(state);
        fire("enter");
        setPhase("busy");
        const hero = creatureFor(state.start).name;
        const opening = state.isGlitch
          ? [
              `A wild GLITCH appeared in ${route.name}!`,
              "Two prices here disagree. Find a loop that ends with more money than you began with.",
              `Go, ${hero}!`,
            ]
          : [
              `${route.name} is calm and quiet.`,
              "A sleepy market snores softly. Every price agrees with every other price.",
              `Go, ${hero}! But perhaps nothing here needs fighting...`,
            ];
        say(opening, () => setPhase("menu"));
      } catch (problem) {
        if (!cancelled) setError(problem.message);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [route.id]);

  function finish(result) {
    onFinish({ result, battle: battleRef.current, market: marketRef.current });
  }

  function endDialogue() {
    const then = dialogue ? dialogue.then : null;
    setDialogue(null);
    if (then) then();
  }

  function handleTrade(to) {
    const from = battle.current;
    const heroName = creatureFor(from).name;
    const before = battle.money;
    const { battle: next, outcome } = makeTrade(battle, to);
    update(next);
    setPhase("busy");

    if (outcome.type === "trade") {
      sfx.coin();
      fire("trade");
      say(
        [`${heroName} traded ${fmt(before)} ${from} for ${fmt(next.money)} ${to}!`, `It became ${creatureFor(to).name}.`],
        () => setPhase("menu")
      );
      return;
    }

    const routeText = outcome.route.join(" → ");
    const home = battle.start;

    if (outcome.type === "hit") {
      fire("strike");
      setTimeout(() => {
        sfx.hit();
        setDisplay((d) => ({ ...d, enemyHp: next.enemyHp }));
      }, 750);
      const lines = [
        `Loop: ${routeText}`,
        `${home} ${START_MONEY} became ${home} ${fmt(outcome.final)}!`,
        outcome.damage >= 100
          ? "A critical loop! The best one in the whole market!"
          : `It dealt ${outcome.damage}% damage to the Glitch.`,
      ];
      say(lines, () => {
        if (!outcome.won) {
          setPhase("menu");
          return;
        }
        fire("faintEnemy");
        sfx.win();
        say(["The wild Glitch was defeated!", "The prices agree again."], () => {
          fire("victory");
          setTimeout(() => finish("win"), 1800);
        });
      });
      return;
    }

    fire("hurt");
    setTimeout(() => {
      sfx.hurt();
      setDisplay((d) => ({ ...d, playerHp: next.playerHp }));
    }, 450);
    const lines = [
      `Loop: ${routeText}`,
      `${home} ${START_MONEY} became only ${home} ${fmt(outcome.final)}...`,
      "That loop lost money! Capital -34.",
    ];
    say(lines, () => {
      if (!outcome.lost) {
        setPhase("menu");
        return;
      }
      fire("faintPlayer");
      sfx.lose();
      say(["Your capital ran out!", "You blacked out..."], () => setTimeout(() => finish("lose"), 600));
    });
  }

  function askOracle() {
    const loop = market.analysis.loop;
    update({ ...battle, oracleUsed: true });
    setPhase("busy");
    fire("peek");
    const lines = ["You raise the Oracle Lens. Bellman-Ford begins its passes..."];
    if (loop) {
      lines.push(`It found a negative cycle: ${loop.route.join(" → ")}.`);
      lines.push("Careful: Bellman-Ford finds a profitable loop, not always the best one.");
    } else {
      lines.push("The costs settle without any negative cycle.");
      lines.push("This market is fair. Perhaps running away is the winning move.");
    }
    say(lines, () => setPhase("menu"));
  }

  function toggleLogLens() {
    const next = { ...battle, logLens: !battle.logLens };
    update(next);
    setPhase("busy");
    say(
      next.logLens
        ? ["Log Lens on! Every trade now shows its −ln(rate).", "Negative numbers are good. A loop that adds up below zero makes money."]
        : ["Log Lens off."],
      () => setPhase("menu")
    );
  }

  function run() {
    setPhase("busy");
    if (battle.isGlitch) {
      say(["You slip away from the Glitch...", "It will still be here when you come back."], () => onExit());
      return;
    }
    say(
      ["You read the market correctly: every loop loses money.", "Walking away was the winning move!"],
      () => finish("win")
    );
  }

  function pickMain(index) {
    if (index === 0) setPhase("fight");
    else if (index === 1) setPhase("bag");
    else if (index === 2) setRateBookOpen(true);
    else run();
  }

  function pickFight(index) {
    const moves = availableMoves(battle);
    if (index >= moves.length) {
      setPhase("menu");
      return;
    }
    handleTrade(moves[index].to);
  }

  function pickBag(index) {
    if (index === 0) askOracle();
    else if (index === 1) toggleLogLens();
    else setPhase("menu");
  }

  if (error) {
    return (
      <div className="hud center-hud">
        <div className="panel notice">
          <h2>The route is closed</h2>
          <p>{error}</p>
          <p className="muted">Is the backend running on port 8000?</p>
          <button className="button" onClick={onExit}>
            Back to map
          </button>
        </div>
      </div>
    );
  }

  if (!battle || !market) {
    return (
      <div className="hud center-hud">
        <p className="loading">Entering {route.name}…</p>
      </div>
    );
  }

  const hero = creatureFor(battle.current);
  const moves = availableMoves(battle);
  const enemyName = battle.isGlitch ? "GLITCH" : "STILLNESS";
  const trail = [battle.start, ...battle.trades.map((trade) => trade.to)].join(" → ");

  let menu = null;
  if (!dialogue && phase === "menu") {
    menu = (
      <Menu
        key="main"
        columns={2}
        items={[{ label: "TRADE" }, { label: "BAG" }, { label: "RATES" }, { label: "RUN" }]}
        onPick={pickMain}
      />
    );
  } else if (!dialogue && phase === "fight") {
    menu = (
      <Menu
        key="fight"
        columns={1}
        title="Trade into..."
        items={[
          ...moves.map((move) => ({
            label: `${move.to}  ×${move.rate}`,
            hint: battle.logLens ? `−ln ${move.weight.toFixed(4)}` : creatureFor(move.to).name,
          })),
          { label: "BACK" },
        ]}
        onPick={pickFight}
        onBack={() => setPhase("menu")}
      />
    );
  } else if (!dialogue && phase === "bag") {
    menu = (
      <Menu
        key="bag"
        columns={1}
        title="Bag"
        items={[
          { label: "Oracle Lens", hint: battle.oracleUsed ? "used" : "ask Bellman-Ford", disabled: battle.oracleUsed },
          { label: "Log Lens", hint: battle.logLens ? "on" : "off" },
          { label: "BACK" },
        ]}
        onPick={pickBag}
        onBack={() => setPhase("menu")}
      />
    );
  }

  return (
    <>
      <div className="scene-layer">
        <BattleScene current={battle.current} enemy={battle.isGlitch ? "glitch" : "calm"} enemyHp={display.enemyHp} cue={cue} />
      </div>

      <div className="hud">
        <div className="foe-box panel">
          <p className="box-name">
            {enemyName} <span>Lv {route.id === "meadow" ? 3 : route.id === "gulch" ? 8 : 5}</span>
          </p>
          <HealthBar value={battle.isGlitch ? display.enemyHp : 100} />
        </div>

        <div className="hero-box panel">
          <p className="box-name">
            {hero.name} <span>Lv {levelFromXp(save.xp)}</span>
          </p>
          <HealthBar label="CAP" value={display.playerHp} />
          <p className="box-money">
            {fmt(battle.money)} {battle.current}
          </p>
          <p className="box-trail">
            {trail} · trade {battle.trades.length}/{MAX_TRADES}
          </p>
        </div>

        <div className="bottom-bar">
          {dialogue ? (
            <DialogueBox key={dialogue.id} lines={dialogue.lines} onDone={endDialogue} />
          ) : (
            <div className="dialogue">
              <p>
                {phase === "menu"
                  ? `What will ${hero.name} do?`
                  : phase === "fight"
                  ? `Start with ${START_MONEY} ${battle.start}. End back in ${battle.start}.`
                  : phase === "bag"
                  ? "Choose a tool."
                  : ""}
              </p>
            </div>
          )}
          <div className="panel menu-panel">{menu}</div>
        </div>
      </div>

      {rateBookOpen && <RateBook currencies={market.analysis.currencies} rates={market.rates} onClose={() => setRateBookOpen(false)} />}
    </>
  );
}
