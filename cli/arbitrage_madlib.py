import math
import random

START_MONEY = 1000

RATES = {
    ("USD", "EUR"): 0.92,   ("EUR", "USD"): 1.0869,
    ("USD", "INR"): 83.0,   ("INR", "USD"): 0.01204,
    ("EUR", "INR"): 90.2,   ("INR", "EUR"): 0.01108,
    ("USD", "JPY"): 150.0,  ("JPY", "USD"): 0.006666,
    ("EUR", "JPY"): 163.0,  ("JPY", "EUR"): 0.006133,
    ("INR", "JPY"): 1.80,   ("JPY", "INR"): 0.5405,
}

GLITCHED_RATES = {
    ("INR", "JPY"): 1.86,
    ("INR", "USD"): 0.01215,
}

PROFIT_STORY = """
It was the last day of the month in {place}, and nobody in the office was smiling.
Least of all {name}.

{name} is a {adjective} person, but even {name} has limits. Nobody in finance
wakes up on the 30th and says, "Great, today is going to be fun."
Said no employee ever.

By 4 PM, {name} had been {verb} for so long that the {animal} outside the
window looked more productive. {number} spreadsheets were still open, and one of
them was off by a tiny amount that nobody could find.

Then, while staring at the exchange-rate screen, {name} noticed something odd.
Going {route} did not lose money. It made money.

"That can't be right," {name} muttered, and checked it twice. It was right.
{start} {start_money:.2f} had quietly become {start} {end_money:.2f}.
A profit of {profit:.2f} {start}, for doing absolutely nothing clever.

{name} did not tell the manager right away. First, {name} went to get some
{food}, because some moments deserve to be celebrated properly. {exclaim}

When the manager finally walked over, it was only to ask for next month's forecast.

Moral of the story: month-end always finds you, but sometimes the market
leaves a little gift on your desk.
"""

NO_PROFIT_STORY = """
It was the last day of the month in {place}, and the office felt very quiet.

{name} is a {adjective} person, but today even that was not helping.
Hours of {verb}, {number} open spreadsheets, and one stubborn number that
refused to match. Nobody in finance loves month-end. Said no employee ever.

{name} checked the exchange rates, hoping for a lucky loop, a small mistake in
the market that could cheer up the day. There was nothing. Every rate was fair,
and no one was going to get free money, not even a {animal}.

So {name} did what any sensible person would do: got some {food}, sat back down,
and started over from the first row. {exclaim}

Moral of the story: efficient markets are fair, but they are not much fun
on the last day of the month.
"""


def find_arbitrage_loop(rates):
    currencies = {currency for pair in rates for currency in pair}
    cost = {currency: 0 for currency in currencies}
    came_from = {currency: None for currency in currencies}
    changed = None

    for _ in range(len(currencies)):
        changed = None
        for (source, target), rate in rates.items():
            new_cost = cost[source] - math.log(rate)
            if new_cost < cost[target] - 1e-12:
                cost[target] = new_cost
                came_from[target] = source
                changed = target
        if changed is None:
            return None

    node = changed
    for _ in range(len(currencies)):
        node = came_from[node]

    loop = [node]
    step = came_from[node]
    while step != node:
        loop.append(step)
        step = came_from[step]
    loop.append(node)

    return loop[::-1]


def money_multiplier(loop, rates):
    multiplier = 1
    for source, target in zip(loop, loop[1:]):
        multiplier *= rates[(source, target)]
    return multiplier


def ask_for_words():
    return {
        "name": input("A trader's name: "),
        "adjective": input("An adjective: "),
        "animal": input("An animal: "),
        "verb": input("A verb ending in -ing: "),
        "food": input("A food: "),
        "place": input("A place: "),
        "number": input("A silly number: "),
        "exclaim": input("An exclamation: "),
    }


def play():
    print("=== CURRENCY ARBITRAGE MAD LIBS ===\n")
    words = ask_for_words()

    rates = dict(RATES)
    if random.random() < 0.8:
        rates.update(GLITCHED_RATES)

    print("\n--- Scanning the market ---")
    loop = find_arbitrage_loop(rates)

    if loop is None:
        print("No arbitrage found.")
        print(NO_PROFIT_STORY.format(**words))
        return

    multiplier = money_multiplier(loop, rates)
    end_money = START_MONEY * multiplier

    print("Arbitrage found:", " -> ".join(loop))
    print(PROFIT_STORY.format(
        **words,
        route=" -> ".join(loop),
        start=loop[0],
        start_money=START_MONEY,
        end_money=end_money,
        profit=end_money - START_MONEY,
    ))


play()
