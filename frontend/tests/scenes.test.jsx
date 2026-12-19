import { useEffect } from "react";
import { vi, describe, it, expect } from "vitest";
import { useThree } from "@react-three/fiber";
import ReactThreeTestRenderer from "@react-three/test-renderer";

vi.mock("@react-three/drei", async (original) => ({
  ...(await original()),
  Html: () => null,
  Sparkles: () => null,
  Environment: () => null,
  Lightformer: () => null,
}));

HTMLCanvasElement.prototype.getContext = () =>
  new Proxy({}, { get: (_, key) => (key === "createRadialGradient" ? () => ({ addColorStop() {} }) : () => {}) });

import { Actors } from "../src/scenes/BattleScene.jsx";
import { Island, Marker } from "../src/scenes/MapScene.jsx";
import { Carousel } from "../src/scenes/TitleScene.jsx";
import { Podium } from "../src/scenes/ResultScene.jsx";
import Confetti from "../src/scenes/Confetti.jsx";
import { ROUTES } from "../src/game/creatures.js";

let clock = null;

function ClockProbe() {
  const found = useThree((state) => state.clock);
  useEffect(() => {
    clock = found;
  }, [found]);
  return null;
}

async function run(renderer, seconds, step = 0.05) {
  const frames = Math.round(seconds / step);
  for (let i = 0; i < frames; i += 1) {
    clock.elapsedTime += step;
    await renderer.advanceFrames(1, step);
  }
}

const battle = (current, enemy, hp, cue) => (
  <>
    <ClockProbe />
    <Actors current={current} enemy={enemy} enemyHp={hp} cue={cue} />
  </>
);

describe("3D scenes run their animations without errors", () => {
  it("battle actors go through every cue", async () => {
    const renderer = await ReactThreeTestRenderer.create(battle("INR", "glitch", 100, { id: 1, name: "enter" }));
    await run(renderer, 1.5);
    const player = renderer.scene.children[0].instance;
    expect(player.scale.x).toBeGreaterThan(0.9);

    const sequence = [
      ["JPY", 100, "trade"],
      ["INR", 82, "strike"],
      ["INR", 82, "hurt"],
      ["INR", 82, "peek"],
      ["INR", 0, "faintEnemy"],
      ["INR", 0, "victory"],
      ["INR", 0, "faintPlayer"],
    ];
    let id = 1;
    for (const [current, hp, name] of sequence) {
      id += 1;
      await renderer.update(battle(current, "glitch", hp, { id, name }));
      await run(renderer, 2);
    }
    expect(player.position.y).toBeLessThan(0.5);
    expect(player.rotation.z).toBeGreaterThan(1.4);
    await renderer.unmount();
  });

  it("strike moves the coin toward the enemy and back", async () => {
    const renderer = await ReactThreeTestRenderer.create(battle("INR", "glitch", 100, { id: 1, name: "idle" }));
    await run(renderer, 0.5);
    const player = renderer.scene.children[0].instance;
    const home = player.position.x;
    await renderer.update(battle("INR", "glitch", 80, { id: 2, name: "strike" }));
    await run(renderer, 0.7);
    expect(player.position.x).toBeGreaterThan(home + 1.5);
    await run(renderer, 1.5);
    expect(Math.abs(player.position.x - home)).toBeLessThan(0.2);
  });

  it("enemy shrinks as its hp drops and vanishes when defeated", async () => {
    const renderer = await ReactThreeTestRenderer.create(battle("INR", "glitch", 100, { id: 1, name: "enter" }));
    await run(renderer, 1.5);
    const foe = renderer.scene.children[1].instance;
    const full = foe.scale.x;
    await renderer.update(battle("INR", "glitch", 20, { id: 2, name: "idle" }));
    await run(renderer, 2);
    expect(foe.scale.x).toBeLessThan(full * 0.8);
    await renderer.update(battle("INR", "glitch", 0, { id: 3, name: "faintEnemy" }));
    await run(renderer, 2);
    expect(foe.scale.x).toBeLessThan(0.05);
  });

  it("calm enemy, map, title and result scenes animate", async () => {
    let renderer = await ReactThreeTestRenderer.create(battle("USD", "calm", 100, { id: 1, name: "enter" }));
    await run(renderer, 1.5);
    await renderer.unmount();

    renderer = await ReactThreeTestRenderer.create(
      <>
        <ClockProbe />
        {ROUTES.map((route, index) => (
          <Island key={route.id} route={route} index={index} locked={index > 0} selected={index === 0} onSelect={() => {}} />
        ))}
        <Marker selected={1} />
      </>
    );
    await run(renderer, 1);
    await renderer.unmount();

    renderer = await ReactThreeTestRenderer.create(
      <>
        <ClockProbe />
        <Carousel />
      </>
    );
    await run(renderer, 1);
    await renderer.unmount();

    renderer = await ReactThreeTestRenderer.create(
      <>
        <ClockProbe />
        <Podium code="EUR" won />
        <Confetti burst={{ id: 1, origin: [0, 4, 0] }} />
      </>
    );
    await run(renderer, 1.5);
    await renderer.unmount();
  });
});
