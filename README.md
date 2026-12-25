# Arbitrage Quest

A story-driven currency-arbitrage strategy game built around a real graph algorithm.

Currencies are collectible coin creatures. A mispriced market is a wild **Glitch**. To defeat it you must find a loop of trades that ends with more money than it started with, which is exactly what the **Bellman-Ford** algorithm detects in the Python backend.

The game is a React + three.js front end with a FastAPI backend, wrapped in a classy "Bureau of Exchange" look: cream paper dialogue boxes, ink-green double borders and brass coins.

## How to play

1. **Meet Professor Bellman.** He asks for your name and words that return, highlighted, in the end-of-match story.
2. **Pick a route on the living 3D map.** Fair Meadow, Glitch Gulch and Wild Grass. Clearing one opens the next.
3. **Read the rules before the match.** The briefing explains the route, controls, 90-second timer and worked trade example. The timer begins when you start.
4. **Battle.** You start with 1,000 in one currency. Each trade shows its rate and the before/after amount. Close a profitable cycle, or correctly walk away from a fair market.

| Menu | What it does |
|---|---|
| TRADE | Swap into another currency. Each move shows its exchange rate. |
| BAG | **Oracle Lens** asks Bellman-Ford for a profitable loop. **Log Lens** shows the −ln(rate) of every move. |
| RATES | Opens the rate book. |
| RUN | Leaves the battle. In a fair market this is the winning move. |

**Rules**

- A loop that ends with more money damages the Glitch. The best loop in the market deals 100%.
- A loop that loses money costs 34 capital. Three mistakes and you black out.
- Defeat the Glitch to earn XP, a badge and a new route. In the calm Fair Meadow, reading the market correctly and running away earns the win.
- The computer rival finishes at 78 seconds. Faster wins score more. Signed-in matches submit route proofs and server-timed scores to the live leaderboard.

**Controls:** arrow keys and Enter, or click. Escape or Backspace goes back in a menu.

## How the algorithm powers the game

1. Each currency is a node and each exchange rate is a directed edge.
2. A loop makes money when the product of its rates is greater than 1.
3. With weight `w = -ln(rate)` that product becomes a sum, and the loop makes money when the sum is negative. That is a negative cycle.
4. Bellman-Ford starts every cost at 0 and runs one pass per currency. If costs still improve on the last pass, a negative cycle exists, and the `came_from` links rebuild the loop.

The backend also checks every short loop by brute force. That is how the game knows which loop is the best one and scales the damage. Bellman-Ford finds *a* negative cycle, not always the best, which is why the Oracle Lens comes with a warning.

## Project structure

```
backend/      FastAPI app, algorithm (arbitrage.py), story writer (story.py)
frontend/     React + Vite + three.js game
  src/game/       battle rules, creatures and routes, saves, sound
  src/scenes/     3D scenes: coins, title, map, battle, result
  src/screens/    title, intro, map, battle, result
  src/components/ dialogue box, menus, health bars, coin-dex
  tests/          play-through test and 3D animation tests
tests/        pytest tests for the algorithm and the API
cli/          the original command-line Mad Libs game
.github/      CI that runs every test and builds the game
```

## Run it

You need Python 3.10+ and Node 18+.

**Backend**

```bash
python -m venv .venv
source .venv/bin/activate        # Windows: .venv\Scripts\activate
pip install -r requirements-dev.txt
cd backend
uvicorn app:app --reload
```

**Frontend (development)**

```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:5173. Vite forwards `/api` to the backend on port 8000.

**One server for everything**

```bash
cd frontend && npm install && npm run build
cd ../backend && uvicorn app:app
```

The backend then serves the game at http://localhost:8000.

## Firebase cloud setup

Cloud accounts, cross-device progress and the realtime leaderboard require a Firebase project. Guest/local play still works without it.

1. Create a project in the [Firebase Console](https://console.firebase.google.com/).
2. In **Authentication → Sign-in method**, enable **Email/Password**.
3. Create a **Cloud Firestore** database. Choose a location and start in production mode.
4. Register a Web App in **Project settings → General**. Copy its web-app config into the matching `VITE_FIREBASE_*` fields in a root `.env` file. Start from `.env.example`. The web API key is client configuration, not an admin secret; restrict it to your app domains in Google Cloud.
5. In **Project settings → Service accounts**, create a private key for the backend service account. Store its JSON outside this repository. Set `GOOGLE_APPLICATION_CREDENTIALS` in `.env` to that file's absolute path and set `FIREBASE_PROJECT_ID` to your project ID. Never commit or share the service-account JSON.
6. Install the Firebase CLI, sign in, select your project, and publish the restrictive database rules:

  ```powershell
  npm install -g firebase-tools
  firebase login
  firebase use --add
  firebase deploy --only firestore:rules
  ```

7. Copy `.env.example` to `.env` in the repository root and fill in the values. The root `.env` is ignored by Git. Vite exposes only keys prefixed `VITE_`; the backend loads the server settings from the same file.
8. Restart the backend and frontend. Sign in or create an account on the title screen. Verify a match to create a leaderboard entry; the standings update through Firestore listeners without a reload.

The browser can read the public leaderboard, but Firestore rules deny browser writes to all collections. The FastAPI backend verifies Firebase ID tokens, scopes profile access to the token UID, issues match sessions, checks submitted loops against stored rates and server time, and writes scores/progression using its Admin SDK. A confirmed **New Game** removes the signed-in profile and its leaderboard row.

For deployment, set the same environment variables in the backend host's secret manager, add the production frontend domain to Firebase Authentication's authorized domains, and keep service-account credentials out of the frontend build.

## Tests

```bash
pytest                                  # algorithm and API
cd frontend && npm test                 # needs the backend running on port 8000
```

The frontend tests play the whole game (intro, calm route, glitch route, black-out) against the real backend, and run every 3D animation cue headlessly.

## API

| Method | Path | Purpose |
|---|---|---|
| GET | `/api/health` | Health check |
| GET | `/api/sample?mode=fair\|mispriced\|random` | Exchange rates for a route |
| POST | `/api/detect` | Run Bellman-Ford. Body: `{"rates": [{"source", "target", "rate"}], "start_money": 1000}` |
| POST | `/api/story` | Mad Libs victory story. Body adds `"words": {"name": "...", ...}` |

## Notes

- Guests save progress in localStorage. Signed-in users sync words and verified XP, levels, badges, unlocked routes and discovered profitable loops to Firestore.
- Sound effects are generated in the browser. Use the button at the top to mute.
- Fonts load from Google Fonts. Without internet the game falls back to Georgia and Courier.
- Rates are generated sample values, not external live forex quotes. Fees, spreads and delays are ignored.
- Without Firebase credentials, sign-in, cloud progress and the real-player leaderboard are unavailable; guest matches remain local and are not submitted as verified scores.

## Author

Hansini Koney, Department of CSE, Chaitanya Bharathi Institute of Technology. Python Workshop Lab, 2025-26.

MIT licensed.
