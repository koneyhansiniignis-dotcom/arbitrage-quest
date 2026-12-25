import { render, screen, fireEvent, waitFor, cleanup } from "@testing-library/react";
import { vi, describe, it, expect, beforeAll } from "vitest";

vi.mock("../src/scenes/TitleScene.jsx", () => ({ default: () => <div data-testid="title-scene" /> }));
vi.mock("../src/scenes/MapScene.jsx", () => ({ default: ({ selected }) => <div data-testid="map-scene" data-selected={selected} /> }));
vi.mock("../src/scenes/ResultScene.jsx", () => ({ default: ({ won }) => <div data-testid="result-scene" data-won={String(won)} /> }));
vi.mock("../src/scenes/BattleScene.jsx", () => ({
  default: ({ current, enemy, enemyHp, cue }) => (
    <div data-testid="battle-scene" data-current={current} data-enemy={enemy} data-hp={enemyHp} data-cue={cue.name} />
  ),
}));

import App from "../src/App.jsx";

const realFetch = globalThis.fetch;
beforeAll(() => {
  globalThis.fetch = (url, options) => realFetch(url.startsWith("/") ? `http://localhost:8000${url}` : url, options);
});

const enter = () => fireEvent.keyDown(window, { key: "Enter" });
const press = async (times = 2) => {
  for (let i = 0; i < times; i += 1) {
    enter();
    await new Promise((r) => setTimeout(r, 15));
  }
};
const clickText = (text) => fireEvent.click(screen.getByText(text).closest("button"));
const sceneAttr = (name) => screen.getByTestId("battle-scene").getAttribute(name);

async function dialogueUntil(check, limit = 80) {
  for (let i = 0; i < limit; i += 1) {
    if (check()) return;
    await press(2);
  }
  throw new Error("dialogue never reached the expected state");
}

describe("full play-through", () => {
  it("plays intro, calm route, then glitch route", async () => {
    localStorage.clear();
    render(<App />);
    await waitFor(() => screen.getByText("NEW GAME"));
    clickText("NEW GAME");

    const answers = { "Your name": "Hansini", "An adjective": "calm", "An animal": "crow", "A verb ending in -ing": "refreshing", "A food": "samosa", "A place": "Hyderabad", "A number": "47", "An exclamation": "Finally!" };
    for (let i = 0; i < 80 && !screen.queryByText("ENTER ROUTE") && !screen.queryByText("SEALED"); i += 1) {
      const input = document.querySelector(".ask input");
      if (input) {
        fireEvent.change(input, { target: { value: answers[input.placeholder] } });
        fireEvent.submit(input.closest("form"));
        await new Promise((r) => setTimeout(r, 10));
      } else {
        await press(2);
      }
    }
    expect(screen.getByText("ENTER ROUTE")).toBeTruthy();
    const saved = JSON.parse(localStorage.getItem("arbitrage-quest-save-v1"));
    expect(saved.name).toBe("Hansini");
    expect(saved.words.food).toBe("samosa");

    clickText("ENTER ROUTE");
    await waitFor(() => screen.getByText("Start 90-second match"));
    clickText("Start 90-second match");
    await waitFor(() => screen.getByTestId("battle-scene"), { timeout: 8000 });
    expect(sceneAttr("data-enemy")).toBe("calm");
    await dialogueUntil(() => screen.queryByText("TRADE"));

    clickText("RATES");
    expect(screen.getByText("Rate book")).toBeTruthy();
    clickText("Close");

    clickText("BAG");
    clickText("Oracle Lens");
    await dialogueUntil(() => screen.queryByText("TRADE"));
    expect(screen.getByText("RUN")).toBeTruthy();

    clickText("RUN");
    await waitFor(() => screen.getByText(/Route cleared/i), { timeout: 15000 }).catch(async () => {
      await dialogueUntil(() => screen.queryByText(/Route cleared/i));
    });
    expect(screen.getByText("+70 XP")).toBeTruthy();
    clickText("Back to the map");

    await waitFor(() => screen.getByText("ENTER ROUTE"));
    expect(screen.getByTestId("map-scene").getAttribute("data-selected")).toBe("1");
    clickText("ENTER ROUTE");
    await waitFor(() => screen.getByText("Start 90-second match"));
    clickText("Start 90-second match");

    await waitFor(() => screen.getByTestId("battle-scene"), { timeout: 8000 });
    expect(sceneAttr("data-enemy")).toBe("glitch");
    await dialogueUntil(() => screen.queryByText("TRADE"));
    expect(sceneAttr("data-current")).toBe("INR");

    clickText("TRADE");
    clickText(/^JPY\s+×/);
    await dialogueUntil(() => screen.queryByText("TRADE"));
    expect(sceneAttr("data-current")).toBe("JPY");
    clickText("TRADE");
    clickText(/^USD\s+×/);
    await dialogueUntil(() => screen.queryByText("TRADE"));
    expect(sceneAttr("data-current")).toBe("USD");
    clickText("TRADE");
    clickText(/^INR\s+×/);
    await dialogueUntil(() => !screen.queryByText("TRADE") && screen.queryByText(/Route cleared/i), 120);

    expect(screen.getByText(/Route cleared/i)).toBeTruthy();
    await waitFor(() => expect(document.querySelector(".story-paper pre").textContent).toMatch(/Hansini/), { timeout: 8000 });
    const after = JSON.parse(localStorage.getItem("arbitrage-quest-save-v1"));
    expect(after.badges).toEqual(["Meadow Badge", "Gulch Badge"]);
    expect(after.unlocked).toBe(3);
    expect(after.loops).toContain("INR → JPY → USD → INR");
  });

  it("loses capital on bad loops and blacks out", async () => {
    localStorage.clear();
    localStorage.setItem("arbitrage-quest-save-v1", JSON.stringify({ name: "T", words: {}, xp: 0, badges: [], loops: [], wins: 0, unlocked: 2 }));
    render(<App />);
    await waitFor(() => screen.getByText("CONTINUE"));
    clickText("CONTINUE");
    await waitFor(() => screen.getByText("ENTER ROUTE"));
    clickText("ENTER ROUTE");
    await waitFor(() => screen.getByText("Start 90-second match"));
    clickText("Start 90-second match");
    await waitFor(() => screen.getByTestId("battle-scene"), { timeout: 8000 });
    await dialogueUntil(() => screen.queryByText("TRADE"));
    for (let i = 0; i < 3; i += 1) {
      clickText("TRADE");
      clickText(/^EUR\s+×/);
      await dialogueUntil(() => screen.queryByText("TRADE"));
      clickText("TRADE");
      clickText(/^INR\s+×/);
      await dialogueUntil(() => screen.queryByText("TRADE") || screen.queryByText(/You blacked out/i) && screen.queryByText(/Back to the map/), 120);
    }
    await dialogueUntil(() => screen.queryByText(/Back to the map/), 120);
    expect(screen.getByText(/You blacked out/i)).toBeTruthy();
  });
});
