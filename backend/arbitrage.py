import itertools
import math

EPSILON = 1e-12

FAIR_RATES = {
    ("USD", "EUR"): 0.92,   ("EUR", "USD"): 1.0869,
    ("USD", "INR"): 83.0,   ("INR", "USD"): 0.01204,
    ("EUR", "INR"): 90.2,   ("INR", "EUR"): 0.01108,
    ("USD", "JPY"): 150.0,  ("JPY", "USD"): 0.006666,
    ("EUR", "JPY"): 163.0,  ("JPY", "EUR"): 0.006133,
    ("INR", "JPY"): 1.80,   ("JPY", "INR"): 0.5405,
}

MISPRICED_RATES = {
    ("INR", "JPY"): 1.86,
    ("INR", "USD"): 0.01215,
}


def list_currencies(rates):
    return sorted({currency for pair in rates for currency in pair})


def money_multiplier(route, rates):
    multiplier = 1.0
    for source, target in zip(route, route[1:]):
        multiplier *= rates[(source, target)]
    return multiplier


def trace_loop(came_from, last_changed, currency_count):
    node = last_changed
    for _ in range(currency_count):
        node = came_from.get(node)
        if node is None:
            return None

    loop = [node]
    step = came_from.get(node)
    while step is not None and step != node:
        loop.append(step)
        step = came_from.get(step)
    if step is None:
        return None

    loop.append(node)
    return loop[::-1]


def run_bellman_ford(rates):
    currencies = list_currencies(rates)
    cost = {currency: 0.0 for currency in currencies}
    came_from = {}
    passes = []
    last_changed = None

    for number in range(1, len(currencies) + 1):
        last_changed = None
        updates = []
        for (source, target), rate in rates.items():
            new_cost = cost[source] - math.log(rate)
            if new_cost < cost[target] - EPSILON:
                cost[target] = new_cost
                came_from[target] = source
                last_changed = target
                updates.append(f"{source} -> {target}")
        passes.append({
            "number": number,
            "costs": {currency: round(cost[currency], 4) for currency in currencies},
            "updates": updates,
        })
        if last_changed is None:
            break

    if last_changed is None:
        return None, passes
    return trace_loop(came_from, last_changed, len(currencies)), passes


def describe_loop(loop, rates, start_money):
    legs = []
    money = start_money
    total_weight = 0.0
    for source, target in zip(loop, loop[1:]):
        rate = rates[(source, target)]
        weight = -math.log(rate)
        money *= rate
        total_weight += weight
        legs.append({
            "source": source,
            "target": target,
            "rate": rate,
            "weight": round(weight, 4),
            "money_after": round(money, 2),
        })

    multiplier = money_multiplier(loop, rates)
    return {
        "route": loop,
        "legs": legs,
        "multiplier": round(multiplier, 5),
        "start": round(start_money, 2),
        "final": round(money, 2),
        "profit": round(money - start_money, 2),
        "profit_percent": round((multiplier - 1) * 100, 3),
        "total_weight": round(total_weight, 4),
    }


def list_other_paths(rates, start_money, longest=4):
    currencies = list_currencies(rates)
    paths = []
    for size in range(2, min(len(currencies), longest) + 1):
        for combo in itertools.permutations(currencies, size):
            if combo[0] != min(combo):
                continue
            route = list(combo) + [combo[0]]
            if any((a, b) not in rates for a, b in zip(route, route[1:])):
                continue
            multiplier = money_multiplier(route, rates)
            paths.append({
                "route": route,
                "multiplier": round(multiplier, 5),
                "final": round(start_money * multiplier, 2),
                "profitable": multiplier > 1 + EPSILON,
            })
    paths.sort(key=lambda path: path["multiplier"], reverse=True)
    return paths


def analyze_market(rates, start_money=1000.0):
    loop, passes = run_bellman_ford(rates)
    details = None
    if loop is not None and money_multiplier(loop, rates) > 1 + EPSILON:
        details = describe_loop(loop, rates, start_money)

    return {
        "currencies": list_currencies(rates),
        "arbitrage": details is not None,
        "loop": details,
        "passes": passes,
        "other_paths": list_other_paths(rates, start_money),
    }
