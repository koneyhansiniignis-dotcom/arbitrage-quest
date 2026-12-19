import { useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Sparkles } from "@react-three/drei";
import Coin from "./Coin.jsx";
import Lights from "./Lights.jsx";

const CODES = ["USD", "EUR", "INR", "JPY"];

function Orbiter({ code, index }) {
  const group = useRef();
  const angle = (index / CODES.length) * Math.PI * 2;

  useFrame(({ clock }) => {
    group.current.position.y = Math.sin(clock.elapsedTime * 1.4 + index * 1.6) * 0.35;
  });

  return (
    <group position={[Math.cos(angle) * 3.4, 0, Math.sin(angle) * 3.4]} rotation={[0, Math.PI / 2 - angle, 0]}>
      <group ref={group}>
        <Coin code={code} scale={0.95} />
      </group>
    </group>
  );
}

export function Carousel() {
  const group = useRef();
  const knot = useRef();

  useFrame((_, delta) => {
    group.current.rotation.y += delta * 0.32;
    knot.current.rotation.x += delta * 0.4;
    knot.current.rotation.y += delta * 0.25;
  });

  return (
    <group ref={group} rotation={[0.12, 0, 0]}>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[3.4, 0.03, 8, 160]} />
        <meshStandardMaterial color="#c9a24b" metalness={1} roughness={0.3} />
      </mesh>
      <mesh ref={knot}>
        <torusKnotGeometry args={[0.8, 0.22, 160, 24]} />
        <meshStandardMaterial color="#c9a24b" metalness={1} roughness={0.22} />
      </mesh>
      {CODES.map((code, index) => (
        <Orbiter key={code} code={code} index={index} />
      ))}
    </group>
  );
}

export default function TitleScene() {
  return (
    <Canvas camera={{ position: [0, 1.4, 9.5], fov: 40 }} dpr={[1, 2]}>
      <Lights />
      <Carousel />
      <Sparkles count={90} scale={[16, 8, 16]} size={3} speed={0.4} color="#e8c675" />
    </Canvas>
  );
}
