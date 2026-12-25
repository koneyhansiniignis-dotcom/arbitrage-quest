import random
import os
import uuid
from datetime import datetime, timezone
from functools import lru_cache
from pathlib import Path
from typing import Literal

import firebase_admin
from firebase_admin import auth as firebase_auth, credentials, firestore
from fastapi import Depends, FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field
from dotenv import load_dotenv

from arbitrage import FAIR_RATES, MISPRICED_RATES, analyze_market
from story import build_story

load_dotenv(Path(__file__).resolve().parent.parent / ".env")

app = FastAPI(title="Currency Arbitrage Detector")
bearer = HTTPBearer(auto_error=False)
ROUTES = {
    "meadow": ("fair", "Meadow Badge"),
    "gulch": ("mispriced", "Gulch Badge"),
    "grass": ("random", "Grass Badge"),
    "river": ("random", "River Badge"),
    "canyon": ("random", "Canyon Badge"),
    "marsh": ("random", "Marsh Badge"),
    "ridge": ("random", "Ridge Badge"),
    "citadel": ("random", "Citadel Badge"),
    "apex": ("boss", "Apex Crown"),
}

LEVEL_CONFIGS = {
    "meadow": {"currencies": ["USD", "EUR", "INR"], "loop_len": 3, "edge_boost": 0.0, "time_limit": 90, "rival_seconds": 78, "fair": True},
    "gulch": {"currencies": ["USD", "EUR", "INR"], "loop_len": 3, "edge_boost": 0.045, "time_limit": 85, "rival_seconds": 72, "fair": False},
    "grass": {"currencies": ["USD", "EUR", "INR", "JPY"], "loop_len": 3, "edge_boost": 0.038, "time_limit": 80, "rival_seconds": 66, "fair": False},
    "river": {"currencies": ["USD", "EUR", "INR", "JPY"], "loop_len": 4, "edge_boost": 0.032, "time_limit": 75, "rival_seconds": 62, "fair": False},
    "canyon": {"currencies": ["USD", "EUR", "INR", "JPY", "GBP"], "loop_len": 4, "edge_boost": 0.025, "time_limit": 72, "rival_seconds": 58, "fair": False},
    "marsh": {"currencies": ["USD", "EUR", "INR", "JPY", "GBP"], "loop_len": 4, "edge_boost": 0.022, "time_limit": 68, "rival_seconds": 54, "fair": False},
    "ridge": {"currencies": ["USD", "EUR", "INR", "JPY", "GBP"], "loop_len": 4, "edge_boost": 0.018, "time_limit": 65, "rival_seconds": 50, "fair": False},
    "citadel": {"currencies": ["USD", "EUR", "INR", "JPY", "GBP", "CHF"], "loop_len": 4, "edge_boost": 0.015, "time_limit": 60, "rival_seconds": 46, "fair": False},
    "apex": {"currencies": ["USD", "EUR", "INR", "JPY", "GBP", "CHF"], "loop_len": 4, "edge_boost": 0.012, "time_limit": 55, "rival_seconds": 42, "fair": False},
}

BASE_USD_VALUES = {
    "USD": 1.0,
    "EUR": 1.087,
    "INR": 0.01205,
    "JPY": 0.00667,
    "GBP": 1.265,
    "CHF": 1.132,
}

MATCH_SECONDS = 90
RIVAL_SECONDS = 78
START_MONEY = 1000.0
MAX_TRADES = 4
FAIL_DAMAGE = 34

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


class RateIn(BaseModel):
    source: str = Field(min_length=2, max_length=6, pattern=r"^[A-Za-z]{2,6}$")
    target: str = Field(min_length=2, max_length=6, pattern=r"^[A-Za-z]{2,6}$")
    rate: float = Field(gt=0, lt=1e9)


class DetectRequest(BaseModel):
    rates: list[RateIn] = Field(min_length=2, max_length=56)
    start_money: float = Field(default=1000, gt=0, lt=1e12)


class StoryRequest(DetectRequest):
    words: dict[str, str] = Field(default_factory=dict)


class ProfileUpdate(BaseModel):
    name: str = Field(min_length=1, max_length=30)
    words: dict[str, str] = Field(default_factory=dict, max_length=8)


class MatchStartRequest(BaseModel):
    route_id: Literal["meadow", "gulch", "grass", "river", "canyon", "marsh", "ridge", "citadel", "apex"]


class MatchFinishRequest(BaseModel):
    match_id: str = Field(min_length=16, max_length=64)
    result: Literal["win", "lose", "timeout"]


class MatchTradeRequest(BaseModel):
    match_id: str = Field(min_length=16, max_length=64)
    target: str = Field(min_length=2, max_length=6, pattern=r"^[A-Za-z]{2,6}$")


class MatchAbandonRequest(BaseModel):
    match_id: str = Field(min_length=16, max_length=64)


def to_rate_table(rates):
    table = {}
    for item in rates:
        source = item.source.strip().upper()
        target = item.target.strip().upper()
        if source == target:
            raise HTTPException(status_code=422, detail=f"{source} cannot trade with itself.")
        pair = (source, target)
        if pair in table:
            raise HTTPException(status_code=422, detail=f"Duplicate rate for {source} to {target}.")
        table[pair] = item.rate
    return table


def to_rate_list(table):
    return [{"source": s, "target": t, "rate": r} for (s, t), r in table.items()]


def firebase_app():
    project_id = os.getenv("FIREBASE_PROJECT_ID") or os.getenv("GOOGLE_CLOUD_PROJECT")
    if not project_id:
        raise HTTPException(status_code=503, detail="Cloud services are not configured.")
    try:
        return firebase_admin.get_app()
    except ValueError:
        try:
            return firebase_admin.initialize_app(credentials.ApplicationDefault(), {"projectId": project_id})
        except Exception as error:
            raise HTTPException(status_code=503, detail="Firebase Admin credentials are unavailable.") from error


@lru_cache(maxsize=1)
def firestore_client():
    return firestore.client(app=firebase_app())


def authenticated_uid(
    credentials_in: HTTPAuthorizationCredentials | None = Depends(bearer),
):
    if credentials_in is None:
        raise HTTPException(status_code=401, detail="Sign in to use cloud progress and matches.")
    try:
        decoded = firebase_auth.verify_id_token(credentials_in.credentials, app=firebase_app())
    except HTTPException:
        raise
    except Exception as error:
        raise HTTPException(status_code=401, detail="Your sign-in has expired. Sign in again.") from error
    return decoded["uid"]


def profile_defaults():
    return {
        "name": "Trader",
        "words": {},
        "xp": 0,
        "badges": [],
        "loops": [],
        "wins": 0,
        "unlocked": 1,
        "stars": {},
        "total_score": 0,
        "best_time": 0,
    }


def generate_level_rates(level_id: str) -> dict:
    cfg = LEVEL_CONFIGS.get(level_id)
    if not cfg:
        return dict(FAIR_RATES)
    currencies = cfg["currencies"]
    jitter = {c: BASE_USD_VALUES[c] * random.uniform(0.96, 1.04) for c in currencies}
    table = {}
    for a in currencies:
        for b in currencies:
            if a == b:
                continue
            # Slight spread so random loops are slightly below 1.0
            fair = jitter[a] / jitter[b]
            table[(a, b)] = round(fair * 0.996, 5)
    if not cfg["fair"] and cfg["edge_boost"] > 0:
        loop_nodes = random.sample(currencies, min(cfg["loop_len"], len(currencies)))
        loop = loop_nodes + [loop_nodes[0]]
        boost_per_leg = (1.0 + cfg["edge_boost"]) ** (1.0 / len(loop_nodes))
        for a, b in zip(loop, loop[1:]):
            table[(a, b)] = round((jitter[a] / jitter[b]) * boost_per_leg, 5)
    return table


def validate_loop(route, rates):
    if len(route) < 3 or route[0] != route[-1]:
        return False, 1.0
    multiplier = 1.0
    for source, target in zip(route, route[1:]):
        rate = rates.get((source, target))
        if rate is None:
            return False, 1.0
        multiplier *= rate
    return True, multiplier


def apply_match_trade(match, target):
    source = match["current_currency"]
    target = target.strip().upper()
    start = match["start_currency"]
    trade_count = match["trade_count"]
    rates = to_rate_table([RateIn(**item) for item in match["rates"]])
    rate = rates.get((source, target))
    if rate is None:
        raise HTTPException(status_code=422, detail=f"No quote from {source} to {target}.")
    if trade_count >= MAX_TRADES:
        raise HTTPException(status_code=422, detail="The loop has reached its trade limit.")
    if trade_count >= MAX_TRADES - 1 and target != start:
        raise HTTPException(status_code=422, detail=f"Your final trade must return to {start}.")

    before = match["money"]
    after = before * rate
    path = [*match["current_path"], target]
    trades = [*match["current_trades"], {"from": source, "to": target, "rate": rate, "before": before, "after": after}]
    updated = {
        **match,
        "current_currency": target,
        "money": after,
        "trade_count": trade_count + 1,
        "current_path": path,
        "current_trades": trades,
    }
    outcome = {"type": "trade", "from": source, "to": target, "rate": rate, "before": before, "after": after}

    if target == start:
        valid, multiplier = validate_loop(path, rates)
        loop_text = " → ".join(path)
        outcome.update({"route": path, "multiplier": multiplier})
        updated["last_attempt"] = path
        updated["last_attempt_trades"] = trades
        if valid and multiplier > 1 + 1e-9:
            span = max(match["best_multiplier"] - 1, 1e-9)
            damage = min(100, max(1, round(((multiplier - 1) / span) * 100)))
            updated["enemy_hp"] = max(0, match["enemy_hp"] - damage)
            updated["profitable_routes"] = [*match["profitable_routes"], loop_text]
            outcome.update({"type": "hit", "damage": damage, "won": updated["enemy_hp"] == 0})
        else:
            updated["player_hp"] = max(0, match["player_hp"] - FAIL_DAMAGE)
            outcome.update({"type": "miss", "lost": updated["player_hp"] == 0})
        updated.update({"current_currency": start, "money": START_MONEY, "trade_count": 0, "current_path": [start], "current_trades": []})
    return updated, outcome


@app.get("/api/health")
def health():
    return {"status": "ok"}


@app.get("/api/cloud/status")
def cloud_status():
    configured = bool(os.getenv("FIREBASE_PROJECT_ID") or os.getenv("GOOGLE_CLOUD_PROJECT"))
    return {"configured": configured}


def profile_view(data):
    profile = profile_defaults()
    profile.update(data or {})
    profile["level"] = profile["xp"] // 100 + 1
    return profile


@app.get("/api/profile")
def get_profile(uid: str = Depends(authenticated_uid)):
    try:
        snapshot = firestore_client().collection("profiles").document(uid).get()
        return {"profile": profile_view(snapshot.to_dict()) if snapshot.exists else None}
    except HTTPException:
        raise
    except Exception as error:
        raise HTTPException(status_code=503, detail="Could not load cloud progress.") from error


@app.put("/api/profile")
def put_profile(update: ProfileUpdate, uid: str = Depends(authenticated_uid)):
    allowed_words = {"name", "adjective", "animal", "verb", "food", "place", "number", "exclaim"}
    words = {key: str(value).strip()[:40] for key, value in update.words.items() if key in allowed_words}
    try:
        reference = firestore_client().collection("profiles").document(uid)
        reference.set({
            "name": update.name.strip()[:30] or "Trader",
            "words": words,
            "updated_at": firestore.SERVER_TIMESTAMP,
        }, merge=True)
        return {"profile": profile_view(reference.get().to_dict())}
    except HTTPException:
        raise
    except Exception as error:
        raise HTTPException(status_code=503, detail="Could not save cloud progress.") from error


@app.delete("/api/profile")
def delete_profile(uid: str = Depends(authenticated_uid)):
    try:
        db = firestore_client()
        db.collection("profiles").document(uid).delete()
        db.collection("leaderboard").document(uid).delete()
        return {"status": "deleted"}
    except HTTPException:
        raise
    except Exception as error:
        raise HTTPException(status_code=503, detail="Could not reset cloud progress.") from error


@app.post("/api/matches/start")
def begin_match(request: MatchStartRequest, uid: str = Depends(authenticated_uid)):
    route_ids = list(ROUTES)
    route_index = route_ids.index(request.route_id)
    try:
        db = firestore_client()
        profile_ref = db.collection("profiles").document(uid)
        profile = profile_view(profile_ref.get().to_dict())
        if route_index >= profile["unlocked"]:
            raise HTTPException(status_code=403, detail="Clear the previous route to unlock this match.")
        cfg = LEVEL_CONFIGS.get(request.route_id, {"time_limit": MATCH_SECONDS, "rival_seconds": RIVAL_SECONDS})
        rates = sample(ROUTES[request.route_id][0], level=request.route_id)["rates"]
        table = to_rate_table([RateIn(**item) for item in rates])
        analysis = analyze_market(table)
        best_path = next((path for path in analysis["other_paths"] if path["profitable"]), None)
        start_currency = best_path["route"][0] if best_path else analysis["currencies"][0]
        match_id = uuid.uuid4().hex
        db.collection("matches").document(match_id).set({
            "uid": uid,
            "route_id": request.route_id,
            "rates": rates,
            "analysis": analysis,
            "start_currency": start_currency,
            "current_currency": start_currency,
            "money": START_MONEY,
            "trade_count": 0,
            "current_path": [start_currency],
            "current_trades": [],
            "last_attempt": [],
            "last_attempt_trades": [],
            "profitable_routes": [],
            "enemy_hp": 100,
            "player_hp": 100,
            "time_limit": cfg.get("time_limit", MATCH_SECONDS),
            "rival_seconds": cfg.get("rival_seconds", RIVAL_SECONDS),
            "best_multiplier": best_path["multiplier"] if best_path else 1,
            "started_at": datetime.now(timezone.utc),
            "status": "active",
        })
        return {"match_id": match_id, "rates": rates, "analysis": analysis, "time_limit": cfg.get("time_limit", MATCH_SECONDS), "rival_seconds": cfg.get("rival_seconds", RIVAL_SECONDS)}
    except HTTPException:
        raise
    except Exception as error:
        raise HTTPException(status_code=503, detail="Could not start a verified cloud match.") from error


@app.post("/api/matches/trade")
def record_match_trade(request: MatchTradeRequest, uid: str = Depends(authenticated_uid)):
    try:
        db = firestore_client()
        match_ref = db.collection("matches").document(request.match_id)
        transaction = db.transaction()

        @firestore.transactional
        def commit(tx):
            match = match_ref.get(transaction=tx).to_dict()
            if not match or match.get("uid") != uid:
                raise HTTPException(status_code=404, detail="Match not found.")
            if match.get("status") != "active":
                raise HTTPException(status_code=409, detail="This match is no longer active.")
            started = match["started_at"]
            if started.tzinfo is None:
                started = started.replace(tzinfo=timezone.utc)
            if (datetime.now(timezone.utc) - started).total_seconds() >= MATCH_SECONDS:
                raise HTTPException(status_code=409, detail="The match clock expired.")
            updated, outcome = apply_match_trade(match, request.target)
            tx.update(match_ref, {
                "current_currency": updated["current_currency"],
                "money": updated["money"],
                "trade_count": updated["trade_count"],
                "current_path": updated["current_path"],
                "current_trades": updated["current_trades"],
                "last_attempt": updated["last_attempt"],
                "last_attempt_trades": updated["last_attempt_trades"],
                "profitable_routes": updated["profitable_routes"],
                "enemy_hp": updated["enemy_hp"],
                "player_hp": updated["player_hp"],
            })
            return outcome

        return commit(transaction)
    except HTTPException:
        raise
    except Exception as error:
        raise HTTPException(status_code=503, detail="Could not verify the trade.") from error


@app.post("/api/matches/finish")
def finish_match(request: MatchFinishRequest, uid: str = Depends(authenticated_uid)):
    try:
        db = firestore_client()
        match_ref = db.collection("matches").document(request.match_id)
        match = match_ref.get().to_dict()
        if not match or match.get("uid") != uid:
            raise HTTPException(status_code=404, detail="Match not found.")
        if match.get("status") != "active":
            raise HTTPException(status_code=409, detail="This match has already been submitted.")
        route_id = match["route_id"]
        route_index = list(ROUTES).index(route_id)
        badge = ROUTES[route_id][1]
        profile_ref = db.collection("profiles").document(uid)
        leaderboard_ref = db.collection("leaderboard").document(uid)
        transaction = db.transaction()

        @firestore.transactional
        def commit(tx):
            current_match = match_ref.get(transaction=tx).to_dict()
            if not current_match or current_match.get("uid") != uid or current_match.get("status") != "active":
                raise HTTPException(status_code=409, detail="This match has already been submitted.")
            started = current_match["started_at"]
            if started.tzinfo is None:
                started = started.replace(tzinfo=timezone.utc)
            elapsed = max(0, int((datetime.now(timezone.utc) - started).total_seconds()))
            if elapsed > MATCH_SECONDS + 3:
                raise HTTPException(status_code=409, detail="The match clock expired.")
            has_arbitrage = bool(current_match["analysis"]["arbitrage"])
            if request.result == "timeout" and elapsed < MATCH_SECONDS - 2:
                raise HTTPException(status_code=422, detail="The match timer has not expired.")
            if request.result == "win" and has_arbitrage and current_match["enemy_hp"] > 0:
                raise HTTPException(status_code=422, detail="Close enough verified profitable loops to defeat the Glitch first.")
            if request.result == "lose" and current_match["player_hp"] > 0:
                raise HTTPException(status_code=422, detail="The server has not recorded a blackout for this match.")
            remaining = max(0, MATCH_SECONDS - elapsed)
            score = 400 + remaining * 10 + 100 if request.result == "win" else 0
            profile = profile_view(profile_ref.get(transaction=tx).to_dict())
            previous = leaderboard_ref.get(transaction=tx).to_dict() or {} if request.result == "win" else {}
            if request.result == "win":
                profile["xp"] += 70 if route_id == "meadow" else 50 + (0 if current_match.get("oracle_used") else 20) + round(current_match["player_hp"] / 5)
                profile["wins"] += 1
                profile["unlocked"] = max(profile["unlocked"], min(len(ROUTES), route_index + 2))
                if badge not in profile["badges"]:
                    profile["badges"].append(badge)
                profile["loops"] = list(dict.fromkeys([*profile["loops"], *current_match["profitable_routes"]]))
            elif request.result == "lose":
                profile["xp"] += 10
            profile_ref.set({**profile, "level": profile["xp"] // 100 + 1, "updated_at": firestore.SERVER_TIMESTAMP}, merge=True)
            if request.result == "win":
                if score > previous.get("score", -1):
                    leaderboard_ref.set({
                        "name": profile["name"],
                        "score": score,
                        "wins": profile["wins"],
                        "route": route_id,
                        "updated_at": firestore.SERVER_TIMESTAMP,
                    })
            tx.update(match_ref, {"status": "finished", "result": request.result, "score": score})
            return profile, score, elapsed

        profile, score, elapsed = commit(transaction)
        rival_score = 400 + (MATCH_SECONDS - RIVAL_SECONDS) * 10 + 100
        return {"score": score, "rival_score": rival_score, "elapsed": elapsed, "profile": profile_view(profile)}
    except HTTPException:
        raise
    except Exception as error:
        raise HTTPException(status_code=503, detail="Could not verify or save this match.") from error


@app.post("/api/matches/abandon")
def abandon_match(request: MatchAbandonRequest, uid: str = Depends(authenticated_uid)):
    try:
        reference = firestore_client().collection("matches").document(request.match_id)
        match = reference.get().to_dict()
        if not match or match.get("uid") != uid:
            raise HTTPException(status_code=404, detail="Match not found.")
        if match.get("status") != "active":
            raise HTTPException(status_code=409, detail="This match is no longer active.")
        reference.update({"status": "abandoned"})
        return {"status": "abandoned"}
    except HTTPException:
        raise
    except Exception as error:
        raise HTTPException(status_code=503, detail="Could not close the active match.") from error


@app.get("/api/sample")
def sample(mode: str = "mispriced", level: str | None = None):
    if level and level in LEVEL_CONFIGS:
        table = generate_level_rates(level)
        return {"rates": to_rate_list(table), "level": level, "config": LEVEL_CONFIGS[level]}
    table = dict(FAIR_RATES)
    if mode == "mispriced" or (mode == "random" and random.random() < 0.8):
        table.update(MISPRICED_RATES)
    return {"rates": to_rate_list(table)}


@app.post("/api/detect")
def detect(request: DetectRequest):
    table = to_rate_table(request.rates)
    return analyze_market(table, request.start_money)


@app.post("/api/story")
def story(request: StoryRequest):
    table = to_rate_table(request.rates)
    analysis = analyze_market(table, request.start_money)
    return {"story": build_story(request.words, analysis), "arbitrage": analysis["arbitrage"]}


FRONTEND_BUILD = Path(__file__).resolve().parent.parent / "frontend" / "dist"
if FRONTEND_BUILD.exists():
    app.mount("/", StaticFiles(directory=FRONTEND_BUILD, html=True), name="frontend")


@app.get("/api/daily")
def daily_challenge():
    today = datetime.now(timezone.utc).strftime("%Y-%m-%d")
    rng = random.Random(today)
    currencies = ["USD", "EUR", "INR", "JPY", "GBP"]
    jitter = {c: BASE_USD_VALUES[c] * rng.uniform(0.96, 1.04) for c in currencies}
    table = {}
    for a in currencies:
        for b in currencies:
            if a != b:
                table[(a, b)] = round((jitter[a] / jitter[b]) * 0.996, 5)
    loop_nodes = rng.sample(currencies, 4)
    loop = loop_nodes + [loop_nodes[0]]
    boost = (1.028) ** 0.25
    for a, b in zip(loop, loop[1:]):
        table[(a, b)] = round((jitter[a] / jitter[b]) * boost, 5)
    return {"date": today, "rates": to_rate_list(table)}


CLUBS = [
    {"id": "meadow-guild", "name": "Meadow Ledger Guild", "members": 18, "focus": "Clean 3-currency loops"},
    {"id": "canyon-runners", "name": "Canyon Runners", "members": 24, "focus": "Daily Challenge speedruns"},
    {"id": "vault-seekers", "name": "Vault Seekers", "members": 12, "focus": "Boss & Black Market runs"},
]


@app.get("/api/clubs")
def list_clubs():
    return {"clubs": CLUBS}
