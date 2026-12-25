from fastapi.testclient import TestClient

from app import app, validate_loop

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


def test_cloud_profile_and_matches_require_sign_in():
    assert client.get("/api/profile").status_code == 401
    assert client.put("/api/profile", json={"name": "Player", "words": {}}).status_code == 401
    assert client.delete("/api/profile").status_code == 401
    assert client.post("/api/matches/start", json={"route_id": "meadow"}).status_code == 401
    assert client.post("/api/matches/finish", json={"match_id": "a" * 32, "result": "win"}).status_code == 401
    assert client.post("/api/matches/abandon", json={"match_id": "a" * 32}).status_code == 401


def test_server_loop_proof_checks_edges_and_closure():
    rates = {("USD", "EUR"): 0.92, ("EUR", "USD"): 1.1}
    valid, multiplier = validate_loop(["USD", "EUR", "USD"], rates)
    assert valid is True
    assert multiplier > 1
    assert validate_loop(["USD", "EUR"], rates)[0] is False
    assert validate_loop(["USD", "JPY", "USD"], rates)[0] is False


def test_detect_rejects_duplicate_rates():
    bad = [{"source": "USD", "target": "EUR", "rate": 0.9}] * 2
    bad.append({"source": "EUR", "target": "USD", "rate": 1.1})
    assert client.post("/api/detect", json={"rates": bad}).status_code == 422


def test_all_nine_levels_generate_valid_markets():
    from app import LEVEL_CONFIGS
    for level_id, cfg in LEVEL_CONFIGS.items():
        res = client.get(f"/api/sample?level={level_id}")
        assert res.status_code == 200
        data = res.json()
        assert len(data["rates"]) >= 6
        detect_res = client.post("/api/detect", json={"rates": data["rates"], "start_money": 1000})
        assert detect_res.status_code == 200
        analysis = detect_res.json()
        if cfg["fair"]:
            assert analysis["arbitrage"] is False
        else:
            assert analysis["arbitrage"] is True
