from arbitrage import FAIR_RATES, MISPRICED_RATES, analyze_market, run_bellman_ford


def mispriced_market():
    table = dict(FAIR_RATES)
    table.update(MISPRICED_RATES)
    return table


def test_fair_market_has_no_arbitrage():
    loop, _ = run_bellman_ford(FAIR_RATES)
    assert loop is None
    assert analyze_market(FAIR_RATES)["arbitrage"] is False


def test_mispriced_market_has_profitable_loop():
    result = analyze_market(mispriced_market(), 1000)
    assert result["arbitrage"] is True
    assert result["loop"]["multiplier"] > 1
    assert result["loop"]["total_weight"] < 0
    assert result["loop"]["route"][0] == result["loop"]["route"][-1]


def test_loop_profit_matches_rates():
    result = analyze_market(mispriced_market(), 1000)
    loop = result["loop"]
    expected = 1000.0
    rates = mispriced_market()
    for source, target in zip(loop["route"], loop["route"][1:]):
        expected *= rates[(source, target)]
    assert abs(loop["final"] - round(expected, 2)) < 0.01


def test_other_paths_are_sorted_best_first():
    paths = analyze_market(mispriced_market())["other_paths"]
    multipliers = [path["multiplier"] for path in paths]
    assert multipliers == sorted(multipliers, reverse=True)
    assert paths[0]["profitable"] is True
