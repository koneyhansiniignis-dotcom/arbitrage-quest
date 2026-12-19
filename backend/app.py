import random
from pathlib import Path

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

from arbitrage import FAIR_RATES, MISPRICED_RATES, analyze_market
from story import build_story

app = FastAPI(title="Currency Arbitrage Detector")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


class RateIn(BaseModel):
    source: str = Field(min_length=2, max_length=6)
    target: str = Field(min_length=2, max_length=6)
    rate: float = Field(gt=0, lt=1e9)


class DetectRequest(BaseModel):
    rates: list[RateIn] = Field(min_length=2, max_length=56)
    start_money: float = Field(default=1000, gt=0, lt=1e12)


class StoryRequest(DetectRequest):
    words: dict[str, str] = {}


def to_rate_table(rates):
    table = {}
    for item in rates:
        source = item.source.strip().upper()
        target = item.target.strip().upper()
        if source == target:
            raise HTTPException(status_code=422, detail=f"{source} cannot trade with itself.")
        table[(source, target)] = item.rate
    return table


def to_rate_list(table):
    return [{"source": s, "target": t, "rate": r} for (s, t), r in table.items()]


@app.get("/api/health")
def health():
    return {"status": "ok"}


@app.get("/api/sample")
def sample(mode: str = "mispriced"):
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
