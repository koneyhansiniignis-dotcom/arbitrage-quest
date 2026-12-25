import { useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Html, Sparkles } from "@react-three/drei";
import Coin from "./Coin.jsx";
import Confetti from "./Confetti.jsx";
import Lights from "./Lights.jsx";
import { prefersStill } from "../game/motion.js";

const BURST = { id: 1, origin: [0, 4, 0] };

export function Podium({ code, won }) {
  const coin = useRef();
  useFrame(({ clock }) => {
    if (prefersStill()) return;
    const t = clock.elapsedTime;
    coin.current.rotation.y = t * (won ? 2 : 0.6);
    coin.current.position.y = 1.9 + (won ? Math.abs(Math.sin(t * 3)) * 0.5 : Math.sin(t) * 0.08);
    coin.current.rotation.z = won ? 0 : Math.sin(t * 0.8) * 0.5;
  });
  return (
    <group>
      <mesh position={[0, 0.4, 0]}>
        <cylinderGeometry args={[1.6, 1.9, 0.8, 48]} />
        <meshStandardMaterial color="#b08a3a" metalness={0.9} roughness={0.35} />
      </mesh>
      <mesh position={[0, 0.82, 0]}>
        <cylinderGeometry args={[1.45, 1.45, 0.05, 48]} />
        <meshStandardMaterial color="#133f31" roughness={0.9} />
      </mesh>
      <group ref={coin} position={[0, 1.9, 0]}>
        <Coin code={code} scale={1.1} />
        <Html center sprite position={[0, 1.5, 0]} style={{ pointerEvents: "none" }}>
          <div className={won ? "stamp stamp-hot" : "stamp stamp-fair"}>{won ? "CLEARED" : "VOID"}</div>
        </Html>
      </group>
    </group>
  );
}

export default function ResultScene({ code, won }) {
  return (
    <Canvas camera={{ position: [0, 2.8, 8], fov: 40 }} dpr={[1, 2]}>
      <Lights />
      <Podium code={code} won={won} />
      {won && !prefersStill() && <Confetti burst={BURST} />}
      {!prefersStill() && <Sparkles count={won ? 80 : 24} scale={[12, 7, 12]} size={3} speed={won ? 0.5 : 0.2} color="#e8c675" />}
    </Canvas>
  );
}
