WORD_KEYS = ["name", "adjective", "animal", "verb", "food", "place", "number", "exclaim"]

PROFIT_STORY = """It was the last day of the month in {place}, and nobody in the office was smiling.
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
leaves a little gift on your desk."""

NO_PROFIT_STORY = """It was the last day of the month in {place}, and the office felt very quiet.

{name} is a {adjective} person, but today even that was not helping.
Hours of {verb}, {number} open spreadsheets, and one stubborn number that
refused to match. Nobody in finance loves month-end. Said no employee ever.

{name} checked the exchange rates, hoping for a lucky loop, a small mistake in
the market that could cheer up the day. There was nothing. Every rate was fair,
and no one was going to get free money, not even a {animal}.

So {name} did what any sensible person would do: got some {food}, sat back down,
and started over from the first row. {exclaim}

Moral of the story: efficient markets are fair, but they are not much fun
on the last day of the month."""


def clean_words(words):
    cleaned = {}
    for key in WORD_KEYS:
        value = str(words.get(key, "")).strip()[:40]
        cleaned[key] = value or "???"
    return cleaned


def build_story(words, analysis):
    cleaned = clean_words(words)
    loop = analysis["loop"]
    if loop is None:
        return NO_PROFIT_STORY.format(**cleaned)

    return PROFIT_STORY.format(
        **cleaned,
        route=" -> ".join(loop["route"]),
        start=loop["route"][0],
        start_money=loop["start"],
        end_money=loop["final"],
        profit=loop["profit"],
    )
