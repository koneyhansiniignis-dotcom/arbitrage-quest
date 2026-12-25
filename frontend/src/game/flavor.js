function word(words, key, fallback) {
  const value = words?.[key];
  return value && String(value).trim() ? String(value).trim() : fallback;
}

export function madlib(words) {
  return {
    name: word(words, "name", "Trader"),
    adjective: word(words, "adjective", "steady"),
    animal: word(words, "animal", "owl"),
    verb: word(words, "verb", "watching"),
    food: word(words, "food", "bread"),
    place: word(words, "place", "the night desk"),
    number: word(words, "number", "3"),
    exclaim: word(words, "exclaim", "There."),
  };
}

export function highlightStory(story, words) {
  if (!story) return [{ text: "", hot: false }];
  const tokens = Object.values(madlib(words))
    .filter((value) => value && value !== "???")
    .sort((a, b) => b.length - a.length);
  if (!tokens.length) return [{ text: story, hot: false }];
  const pattern = new RegExp(`(${tokens.map((value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")})`, "g");
  const parts = [];
  let last = 0;
  story.replace(pattern, (match, _g, index) => {
    if (index > last) parts.push({ text: story.slice(last, index), hot: false });
    parts.push({ text: match, hot: true });
    last = index + match.length;
    return match;
  });
  if (last < story.length) parts.push({ text: story.slice(last), hot: false });
  return parts.length ? parts : [{ text: story, hot: false }];
}
