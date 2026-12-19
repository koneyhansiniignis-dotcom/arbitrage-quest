export const CREATURES = {
  USD: {
    name: "Dollarion",
    symbol: "$",
    title: "The Reserve Guardian",
    blurb: "Heavy, dependable and respected in every market it visits.",
  },
  EUR: {
    name: "Euronyx",
    symbol: "€",
    title: "The Union Weaver",
    blurb: "Many countries stitched into one calm, steady coin.",
  },
  INR: {
    name: "Rupeeka",
    symbol: "₹",
    title: "The Spice Route Sprinter",
    blurb: "Quick on its feet and full of small surprises.",
  },
  JPY: {
    name: "Yenji",
    symbol: "¥",
    title: "The Rising Sun Drifter",
    blurb: "Small in value, huge in numbers, and fond of long trade routes.",
  },
};

export function creatureFor(code) {
  return (
    CREATURES[code] || {
      name: code,
      symbol: code.slice(0, 1),
      title: "A wandering coin",
      blurb: "Nobody knows where it came from.",
    }
  );
}

export const ROUTES = [
  {
    id: "meadow",
    name: "Fair Meadow",
    mode: "fair",
    badge: "Meadow Badge",
    blurb: "A calm market where every price agrees with every other price. Not everything here needs fighting.",
  },
  {
    id: "gulch",
    name: "Glitch Gulch",
    mode: "mispriced",
    badge: "Gulch Badge",
    blurb: "Two prices disagree and a wild Glitch lurks in the gap. Find the loop that ends with more money than it started with.",
  },
  {
    id: "grass",
    name: "Wild Grass",
    mode: "random",
    badge: "Grass Badge",
    blurb: "Anything can happen here. Sometimes the market is fair and sometimes a Glitch hides in the tall grass.",
  },
];
