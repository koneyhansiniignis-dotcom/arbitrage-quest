import { useCallback, useEffect, useRef, useState } from "react";
import BattleScene from "../scenes/BattleScene.jsx";
import DialogueBox from "../components/DialogueBox.jsx";
import Menu from "../components/Menu.jsx";
import HealthBar from "../components/HealthBar.jsx";
import RateBook from "../components/RateBook.jsx";
import { abandonMatch, detect, getSample, recordMatchTrade, startMatch, submitMatch } from "../api.js";
import { START_MONEY, MAX_TRADES, availableMoves, createBattle, makeTrade } from "../game/battle.js";
import { creatureFor } from "../game/creatures.js";
import { levelFromXp } from "../game/store.js";
import { sfx } from "../game/sfx.js";
import { MATCH_SECONDS, RIVAL_SECONDS, RIVAL_SCORE, matchScore } from "../game/score.js";

const fmt = (value) => Number(value).toFixed(2);

export default function BattleScreen({ route, save, onFinish, onExit, cloudEnabled = false }) {
  const [market, setMarket] = useState(null);
  const [battle, setBattle] = useState(null);
  const [display, setDisplay] = useState({ enemyHp: 100, playerHp: 100 });
  const [phase, setPhase] = useState("loading");
  const [dialogue, setDialogue] = useState(null);
  const [cue, setCue] = useState({ id: 0, name: "idle" });
  const [error, setError] = useState("");
  const [rateBookOpen, setRateBookOpen] = useState(false);
  const [combo, setCombo] = useState(0);
  const [flash, setFlash] = useState("");
  const [sticker, setSticker] = useState(null);
  const [punch, setPunch] = useState(0);
  const [remaining, setRemaining] = useState(MATCH_SECONDS);
  const [rivalRemaining, setRivalRemaining] = useState(RIVAL_SECONDS);
  const [rivalWon, setRivalWon] = useState(false);
  const [matchId, setMatchId] = useState(null);
  const [showVersus, setShowVersus] = useState(true);
  const [powerupsLeft, setPowerupsLeft] = useState(2);
  const [frozenUntil, setFrozenUntil] = useState(0);
  const [hintTarget, setHintTarget] = useState("");
  const counter = useRef(0);
  const battleRef = useRef(null);
  const marketRef = useRef(null);
  const startedAt = useRef(Date.now());
  const finishRef = useRef(null);
  const finished = useRef(false);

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
        const match = cloudEnabled ? await startMatch(route.id) : null;
        const sample = match || await getSample(route.mode);
        const analysis = match?.analysis || await detect(sample.rates, START_MONEY);
        if (cancelled) return;
        if (match) setMatchId(match.match_id);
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
              `Prices in ${route.name} are having a fight. A GLITCH crawled out of the gap.`,
              "Close a loop that starts and ends in the same coin, with more money than you began with.",
              `${hero} is already twitching. Don't waste it.`,
            ]
          : [
              `${route.name} is snoring. Every quote agrees with every other quote.`,
              "If the books already balance, the winning move is to walk away.",
              `${hero} looks bored. That's a clue.`,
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
  }, [route.id, cloudEnabled]);

  useEffect(() => {
    const timer = setInterval(() => {
      const elapsed = Math.floor((Date.now() - startedAt.current) / 1000);
      const nextPlayer = Math.max(0, MATCH_SECONDS - elapsed);
      const nextRival = Math.max(0, RIVAL_SECONDS - elapsed);
      setRemaining(nextPlayer);
      setRivalRemaining(nextRival);
      if (nextRival === 0) setRivalWon(true);
      if (nextPlayer === 0) finishRef.current?.("timeout");
    }, 200);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => setShowVersus(false), 1500);
    return () => clearTimeout(timer);
  }, []);

  async function finish(result) {
    if (finished.current) return;
    finished.current = true;
    const durationSeconds = Math.min(MATCH_SECONDS, Math.floor((Date.now() - startedAt.current) / 1000));
    const timeLeft = Math.max(0, MATCH_SECONDS - durationSeconds);
    const report = {
      result,
      battle: battleRef.current,
      market: marketRef.current,
      remaining: timeLeft,
      durationSeconds,
      score: matchScore({ won: result === "win", remaining: timeLeft, playerHp: battleRef.current?.playerHp }),
      rivalScore: RIVAL_SCORE,
    };
    if (matchId) {
      try {
        const verified = await submitMatch(matchId, result);
        report.score = verified.score;
        report.rivalScore = verified.rival_score;
        report.durationSeconds = verified.elapsed;
        report.remaining = Math.max(0, MATCH_SECONDS - verified.elapsed);
        report.verifiedProfile = verified.profile;
      } catch (problem) {
        report.serverError = problem.message;
      }
    }
    onFinish(report);
  }
  finishRef.current = finish;

  function endDialogue() {
    const then = dialogue ? dialogue.then : null;
    setDialogue(null);
    if (then) then();
  }

  async function handleTrade(to) {
    const from = battle.current;
    const heroName = creatureFor(from).name;
    const before = battle.money;
    const { battle: next, outcome } = makeTrade(battle, to);
    setPhase("busy");
    if (matchId) {
      try {
        const verified = await recordMatchTrade(matchId, to);
        if (verified.type !== outcome.type || Math.abs(verified.money - next.money) > 0.02) {
          throw new Error("The server and local trade books no longer match. This match was not scored.");
        }
        if (outcome.type === "hit" && (verified.damage !== outcome.damage || verified.enemy_hp !== next.enemyHp)) {
          throw new Error("The server's battle result did not match the displayed state. This match was not scored.");
        }
        if (outcome.type === "miss" && verified.player_hp !== next.playerHp) {
          throw new Error("The server's battle result did not match the displayed state. This match was not scored.");
        }
      } catch (problem) {
        setError(problem.message);
        return;
      }
    }
    update(next);

    if (outcome.type === "trade") {
      sfx.coin();
      fire("trade");
      setSticker({ id: counter.current, kind: "trade", text: `${from} → ${to}` });
      say(
        [
          `${heroName} traded ${fmt(before)} ${from} at ×${fmt(next.rates[`${from}>${to}`])} for ${fmt(next.money)} ${to}.`,
          `${save.words?.name || "Trader"}, ${save.words?.verb || "watching"} the tape: ${creatureFor(to).name} is up next.`,
        ],
        () => setPhase("menu")
      );
      return;
    }

    const routeText = outcome.route.join(" → ");
    const home = battle.start;

    if (outcome.type === "hit") {
      const nextCombo = combo + 1;
      fire("strike");
      setCombo(nextCombo);
      setPunch((n) => n + 1);
      setSticker({ id: counter.current, kind: "hit", text: nextCombo > 1 ? `LOOP x${nextCombo}  +${outcome.damage}%` : `LOOP +${outcome.damage}%` });
      setTimeout(() => {
        sfx.hit();
        if (nextCombo > 1) sfx.combo(nextCombo);
        setFlash("hit");
        setDisplay((d) => ({ ...d, enemyHp: next.enemyHp }));
      }, 750);
      const lines = [
        `Loop: ${routeText}`,
        `${home} ${START_MONEY} came home as ${home} ${fmt(outcome.final)}. That's the stuff.`,
        outcome.damage >= 100
          ? "Best loop in the book. The Glitch just learned arithmetic."
          : `Glitch took ${outcome.damage}%. Don't get cute — close another if it's still standing.`,
      ];
      say(lines, () => {
        if (!outcome.won) {
          setPhase("menu");
          return;
        }
        fire("faintEnemy");
        sfx.win();
        say(["Glitch popped. Books agree again. Stamp the file and go home."], () => {
          fire("victory");
          setTimeout(() => finish("win"), 1800);
        });
      });
      return;
    }

    fire("hurt");
    setCombo(0);
    setPunch((n) => n + 1);
    setSticker({ id: counter.current, kind: "miss", text: "OOPS" });
    setTimeout(() => {
      sfx.hurt();
      setFlash("hurt");
      setDisplay((d) => ({ ...d, playerHp: next.playerHp }));
    }, 450);
    const lines = [
      `Loop: ${routeText}`,
      `${home} ${START_MONEY} came back as ${home} ${fmt(outcome.final)}. That's a loss.`,
      "Fees ate 34 capital. The combo's gone. Try a different chain.",
      "A losing loop costs 34 capital. The combo is gone. Try a different chain.",
    ];
    say(lines, () => {
      if (!outcome.lost) {
        setPhase("menu");
        return;
      }
      fire("faintPlayer");
      sfx.lose();
      say(["Capital's gone. You blacked out on the night desk."], () => setTimeout(() => finish("lose"), 600));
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
      say(["You leave the Glitch to sulk. It'll still be here tomorrow."], () => {
        if (matchId) abandonMatch(matchId).catch(() => {});
        onExit();
      });
      return;
    }
    say(["Fair market. Walking away is the win. Stamp it."], () => finish("win"));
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
      <div className={`scene-layer${punch ? (punch % 2 ? " stage-punch" : " stage-punch-alt") : ""}`}>
        <BattleScene
          current={battle.current}
          enemy={battle.isGlitch ? "glitch" : "calm"}
          enemyHp={display.enemyHp}
          cue={cue}
          sticker={sticker}
        />
      </div>

      <div className={`hit-flash ${flash}`} key={flash ? `${flash}-${cue.id}` : "flash"} aria-hidden="true" />
      <div className="battle-status" aria-label="Battle status">
        <span className="battle-status-live">● LIVE MARKET</span>
        <span>{battle.trades.length}/{MAX_TRADES} trades</span>
        <span className={remaining <= 15 ? "timer-urgent" : ""}>YOU {String(Math.floor(remaining / 60)).padStart(2, "0")}:{String(remaining % 60).padStart(2, "0")}</span>
        <span>{rivalWon ? "RIVAL FINISHED" : `RIVAL ${String(Math.floor(rivalRemaining / 60)).padStart(2, "0")}:${String(rivalRemaining % 60).padStart(2, "0")}`}</span>
      </div>
      <div className="trade-ribbon">
        {[battle.start, ...battle.trades.map((trade) => trade.to)].map((code, index, codes) => (
          <span className={index === codes.length - 1 ? "trade-ribbon-on" : ""} key={`${code}-${index}`}>
            {code}
          </span>
        ))}
      </div>
      {showVersus && (
        <div className="versus-splash" aria-label={`${save.name || "Trader"} versus ${enemyName}`}>
          <span>{save.name || "TRADER"}</span>
          <strong>VS</strong>
          <span>{enemyName}</span>
        </div>
      )}
      {combo > 1 && <div className="combo-chip">x{combo} loops</div>}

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
            <span className={battle.money >= START_MONEY ? "capital-change gain" : "capital-change loss"}>
              {battle.money >= START_MONEY ? "+" : ""}{fmt(battle.money - START_MONEY)}
            </span>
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
