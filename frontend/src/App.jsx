import { lazy, Suspense, useEffect, useRef, useState } from "react";
const TitleScene = lazy(() => import("./scenes/TitleScene.jsx"));
const TitleScreen = lazy(() => import("./screens/TitleScreen.jsx"));
const RulesScreen = lazy(() => import("./screens/RulesScreen.jsx"));
const IntroScreen = lazy(() => import("./screens/IntroScreen.jsx"));
const MapScreen = lazy(() => import("./screens/MapScreen.jsx"));
const BattleScreen = lazy(() => import("./screens/BattleScreen.jsx"));
const ResultScreen = lazy(() => import("./screens/ResultScreen.jsx"));
const ExplainerScreen = lazy(() => import("./screens/ExplainerScreen.jsx"));
const ExtrasHub = lazy(() => import("./screens/ExtrasHub.jsx"));
const CoinDex = lazy(() => import("./components/CoinDex.jsx"));
import { ROUTES } from "./game/creatures.js";
import { XP_CALM_READ, xpForWin } from "./game/battle.js";
import { EMPTY_SAVE, levelFromXp, loadSave, writeSave } from "./game/store.js";
import { setMuted } from "./game/sfx.js";
import { loadStill, setStill } from "./game/motion.js";
import { deleteCloudProfile, getCloudProfile, saveCloudProfile, setTokenProvider } from "./api.js";

export default function App() {
  const [screen, setScreen] = useState("title");
  const [save, setSave] = useState(() => loadSave());
  const [route, setRoute] = useState(ROUTES[0]);
  const [battleId, setBattleId] = useState(0);
  const [report, setReport] = useState(null);
  const [explainerFrom, setExplainerFrom] = useState("title");
  const [dexOpen, setDexOpen] = useState(false);
  const [muted, setMutedState] = useState(false);
  const [still, setStillState] = useState(() => loadStill());
  const [user, setUser] = useState(null);
  const [leaderboard, setLeaderboard] = useState([]);
  const [cloudError, setCloudError] = useState("");
  const [authEmail, setAuthEmail] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [authError, setAuthError] = useState("");
  const [authBusy, setAuthBusy] = useState(false);
  const saveRef = useRef(save);
  saveRef.current = save;
  const cloudReady = Boolean(import.meta.env.VITE_FIREBASE_API_KEY && import.meta.env.VITE_FIREBASE_PROJECT_ID);

  useEffect(() => {
    setStill(still);
  }, [still]);

  useEffect(() => {
    if (!cloudReady) return undefined;
    let cancelled = false;
    let stopAuth = () => {};
    let stopLeaderboard = () => {};
    import("./cloud/firebase.js").then(({ watchAuth, watchLeaderboard }) => {
      if (cancelled) return;
      stopAuth = watchAuth(async (nextUser) => {
        setUser(nextUser);
        setTokenProvider(nextUser ? () => nextUser.getIdToken() : null);
        if (!nextUser) return;
        try {
          const { profile } = await getCloudProfile();
          if (profile) {
            setSave(profile);
            saveRef.current = profile;
            writeSave(profile);
          } else if (saveRef.current) {
            await saveCloudProfile({ name: saveRef.current.name || "Trader", words: saveRef.current.words || {} });
          }
          setCloudError("");
        } catch (error) {
          setCloudError(error.message);
        }
      });
      stopLeaderboard = watchLeaderboard(setLeaderboard, (error) => setCloudError(error.message));
    });
    return () => {
      cancelled = true;
      stopAuth();
      stopLeaderboard();
    };
  }, [cloudReady]);

  function updateSave(next) {
    setSave(next);
    saveRef.current = next;
    writeSave(next);
    if (user) {
      saveCloudProfile({ name: next.name || "Trader", words: next.words || {} })
        .catch((error) => setCloudError(error.message));
    }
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
    setScreen("rules");
  }

  function startBattle() {
    setBattleId((value) => value + 1);
    setScreen("battle");
  }

  function handleFinish({ result, battle, market, remaining, durationSeconds, score, rivalScore, verifiedProfile, serverError }) {
    const index = ROUTES.indexOf(route);
    const cleared = result === "win";
    let gained = 0;
    if (cleared) gained = battle.isGlitch ? xpForWin(battle) : XP_CALM_READ;
    else if (result === "lose") gained = 10;

    const totalXp = verifiedProfile?.xp ?? save.xp + gained;
    gained = totalXp - save.xp;
    const baseBadges = verifiedProfile?.badges ?? save.badges;
    const newBadge = cleared && !save.badges.includes(route.badge) ? route.badge : null;
    const unlocked = verifiedProfile?.unlocked ?? (cleared ? Math.max(save.unlocked, Math.min(ROUTES.length, index + 2)) : save.unlocked);
    const unlockedRoute = unlocked > save.unlocked ? ROUTES[unlocked - 1].name : null;
    const loops = Array.from(new Set([...save.loops, ...battle.found]));
    const timeLimit = route.timeLimit || 90;
    const starsEarned = cleared
      ? remaining >= timeLimit * 0.45 && battle.playerHp >= 75
        ? 3
        : remaining >= timeLimit * 0.2
          ? 2
          : 1
      : 0;
    const nextStars = {
      ...(save.stars || {}),
      ...(starsEarned > 0 ? { [route.id]: Math.max(save.stars?.[route.id] || 0, starsEarned) } : {}),
    };
    const nextTotalScore = (save.totalScore || 0) + (score || 0);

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
      remaining,
      durationSeconds,
      score,
      rivalScore,
      starsEarned,
      serverError,
    });

    updateSave(verifiedProfile || {
      ...save,
      xp: totalXp,
      badges: verifiedProfile ? baseBadges : newBadge ? [...save.badges, newBadge] : save.badges,
      unlocked,
      wins: save.wins + (cleared ? 1 : 0),
      loops,
      stars: nextStars,
      totalScore: nextTotalScore,
    });
    setScreen("result");
  }

  const showTitleScene = screen === "title" || screen === "intro";

  return (
    <div className="stage">
      <div className="grain" aria-hidden="true" />
      <Suspense fallback={<div className="screen-loading" role="status">Preparing the night desk…</div>}>
        {showTitleScene && (
          <div className="scene-layer">
            <TitleScene />
          </div>
        )}

        <div className="screen" key={screen}>
          {screen === "title" && (
          <TitleScreen
            hasSave={Boolean(save)}
            user={user}
            cloudReady={cloudReady}
            leaderboard={leaderboard}
            cloudError={cloudError}
            onSignIn={(email, password) => import("./cloud/firebase.js").then(({ signIn }) => signIn(email, password))}
            onSignUp={(email, password) => import("./cloud/firebase.js").then(({ signUp }) => signUp(email, password))}
            onSignOut={() => import("./cloud/firebase.js").then(({ signOutUser }) => signOutUser())}
            onNew={async () => {
              if (save && !window.confirm("Start over and erase this game's saved progress on this device and account?")) return;
              localStorage.removeItem("arbitrage-quest-save-v1");
              setSave(null);
              saveRef.current = null;
              if (user) {
                try {
                  await deleteCloudProfile();
                } catch (error) {
                  setCloudError(error.message);
                }
              }
              setScreen("auth");
            }}
            onContinue={() => setScreen("map")}
            onExplainer={() => { setExplainerFrom("title"); setScreen("explainer"); }}
          />
          )}
          {screen === "auth" && (
            <div className="hud center-hud">
              <div className="panel explainer-panel" style={{ maxWidth: 440 }}>
                <p className="eyebrow">Trader Account</p>
                <h2>Sign in or play as guest</h2>
                <p className="muted">Save your progress and compete on the live leaderboard across devices.</p>
                {user ? (
                  <div className="cloud-signed-in" style={{ marginTop: 14 }}>
                    <span>Signed in as {user.email}</span>
                    <button type="button" className="button" onClick={() => setScreen("intro")}>Continue</button>
                  </div>
                ) : (
                  <form className="cloud-auth" style={{ marginTop: 14 }} onSubmit={(e) => e.preventDefault()}>
                    <input type="email" autoComplete="email" aria-label="Email" placeholder="Email" value={authEmail} onChange={(e) => setAuthEmail(e.target.value)} required />
                    <input type="password" autoComplete="current-password" aria-label="Password" placeholder="Password (6+ characters)" value={authPassword} onChange={(e) => setAuthPassword(e.target.value)} minLength={6} required />
                    <div className="cloud-auth-actions">
                      <button
                        type="button"
                        disabled={authBusy || !authEmail || authPassword.length < 6}
                        onClick={async () => {
                          setAuthError("");
                          setAuthBusy(true);
                          try {
                            const { signIn } = await import("./cloud/firebase.js");
                            await signIn(authEmail.trim(), authPassword);
                            setAuthPassword("");
                            setScreen("intro");
                          } catch (err) {
                            setAuthError(err.message);
                          } finally {
                            setAuthBusy(false);
                          }
                        }}
                      >
                        Sign in
                      </button>
                      <button
                        type="button"
                        disabled={authBusy || !authEmail || authPassword.length < 6}
                        onClick={async () => {
                          setAuthError("");
                          setAuthBusy(true);
                          try {
                            const { signUp } = await import("./cloud/firebase.js");
                            await signUp(authEmail.trim(), authPassword);
                            setAuthPassword("");
                            setScreen("intro");
                          } catch (err) {
                            setAuthError(err.message);
                          } finally {
                            setAuthBusy(false);
                          }
                        }}
                      >
                        Create account
                      </button>
                    </div>
                    {authError && <p className="cloud-error" role="alert">{authError}</p>}
                    <div className="row-actions" style={{ marginTop: 12 }}>
                      <button type="button" className="button ghost" onClick={() => setScreen("intro")}>Continue as Guest</button>
                    </div>
                  </form>
                )}
              </div>
            </div>
          )}
          {screen === "intro" && <IntroScreen onDone={handleIntroDone} />}
          {screen === "explainer" && (
            <ExplainerScreen
              onBack={() => setScreen(explainerFrom)}
              onPlay={save ? () => setScreen("map") : undefined}
            />
          )}
          {screen === "extras" && save && (
            <ExtrasHub
              save={save}
              onBack={() => setScreen("map")}
              onLaunchRoute={() => {
                setRoute(ROUTES[1]);
                setScreen("rules");
              }}
            />
          )}
          {screen === "rules" && <RulesScreen route={route} onStart={startBattle} onCancel={() => setScreen("map")} />}
          {screen === "map" && save && (
          <MapScreen
            save={save}
            onEnter={handleEnter}
            onDex={() => setDexOpen(true)}
            onExplainer={() => { setExplainerFrom("map"); setScreen("explainer"); }}
            onExtras={() => setScreen("extras")}
            onTitle={() => setScreen("title")}
          />
          )}
          {screen === "battle" && save && (
          <BattleScreen key={battleId} route={route} save={save} cloudEnabled={Boolean(user)} onFinish={handleFinish} onExit={() => setScreen("map")} />
          )}
          {screen === "result" && report && save && (
          <ResultScreen report={report} save={save} leaderboard={leaderboard} onContinue={() => setScreen("map")} />
          )}
        </div>
        {dexOpen && save && <CoinDex save={save} onClose={() => setDexOpen(false)} />}
      </Suspense>

      <div className="wipe" key={`wipe-${screen}`} aria-hidden="true" />

      <button className="mute" onClick={toggleMute} aria-label="toggle sound">
        {muted ? "SOUND OFF" : "SOUND ON"}
      </button>
      <button className="motion-toggle" onClick={() => setStillState((value) => !value)} aria-pressed={still}>
        {still ? "MOTION: REDUCED" : "MOTION: FULL"}
      </button>

    </div>
  );
}
