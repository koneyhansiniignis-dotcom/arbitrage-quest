import { creatureFor } from "../game/creatures.js";

export default function CoinFace({ code, size = 72 }) {
  const creature = creatureFor(code);
  return (
    <div className="coin-face" style={{ width: size, height: size, fontSize: size * 0.42 }}>
      <i className="eye eye-l" />
      <i className="eye eye-r" />
      <span>{creature.symbol}</span>
    </div>
  );
}
