from fastapi.testclient import TestClient

from app import app

client = TestClient(app)


def test_health():
    assert client.get("/api/health").json() == {"status": "ok"}


def test_sample_modes():
    fair = client.get("/api/sample?mode=fair").json()["rates"]
    glitched = client.get("/api/sample?mode=mispriced").json()["rates"]
    assert len(fair) == len(glitched) == 12
    assert fair != glitched


def test_detect_finds_arbitrage():
    rates = client.get("/api/sample?mode=mispriced").json()["rates"]
    body = client.post("/api/detect", json={"rates": rates, "start_money": 1000}).json()
    assert body["arbitrage"] is True
    assert body["loop"]["profit"] > 0


def test_detect_fair_market():
    rates = client.get("/api/sample?mode=fair").json()["rates"]
    body = client.post("/api/detect", json={"rates": rates}).json()
    assert body["arbitrage"] is False


def test_detect_rejects_bad_rate():
    bad = [{"source": "USD", "target": "EUR", "rate": -1}, {"source": "EUR", "target": "USD", "rate": 1}]
    assert client.post("/api/detect", json={"rates": bad}).status_code == 422


def test_story_uses_words():
    rates = client.get("/api/sample?mode=mispriced").json()["rates"]
    words = {"name": "Hansini", "animal": "crow", "food": "samosa", "place": "Hyderabad"}
    body = client.post("/api/story", json={"rates": rates, "words": words}).json()
    assert "Hansini" in body["story"]
    assert "Hyderabad" in body["story"]
