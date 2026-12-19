import { useEffect, useRef } from "react";
import * as THREE from "three";
import { Canvas, useFrame } from "@react-three/fiber";
import { Html, Sparkles } from "@react-three/drei";
import Coin from "./Coin.jsx";
import Lights from "./Lights.jsx";

const SPOTS = [
  [-4.6, 0, 0.5],
  [0, 0, -0.9],
  [4.6, 0, 0.5],
];

const TOP_COLORS = { meadow: "#4f8a5b", gulch: "#8a3a2a", grass: "#2f7a73" };

function Decor({ kind }) {
  if (kind === "meadow") {
    return (
      <group>
        {[[-0.9, 0.4], [0.8, -0.5], [0.2, 0.9], [-0.4, -0.9]].map(([x, z], i) => (
          <group key={i} position={[x, 0.1, z]}>
            <mesh position={[0, 0.25, 0]}>
              <cylinderGeometry args={[0.06, 0.08, 0.5, 8]} />
              <meshStandardMaterial color="#5a3b1d" />
            </mesh>
            <mesh position={[0, 0.7, 0]}>
              <sphereGeometry args={[0.38, 16, 16]} />
              <meshStandardMaterial color="#2f6b3a" roughness={0.8} />
            </mesh>
          </group>
        ))}
      </group>
    );
  }
  if (kind === "gulch") {
    return (
      <group>
        {[[-0.8, 0.3, 0.9], [0.7, -0.4, 1.3], [0.1, 0.8, 0.7], [-0.3, -0.8, 1.1]].map(([x, z, h], i) => (
          <mesh key={i} position={[x, 0.1 + h / 2, z]}>
            <coneGeometry args={[0.28, h, 6]} />
            <meshStandardMaterial color="#3a1c16" roughness={0.7} />
          </mesh>
        ))}
        <mesh position={[0, 1.5, 0]}>
          <octahedronGeometry args={[0.35]} />
          <meshStandardMaterial color="#e0492f" emissive="#c0341c" emissiveIntensity={1.2} />
        </mesh>
      </group>
    );
  }
  return (
    <group>
      {Array.from({ length: 14 }, (_, i) => {
        const angle = i * 2.4;
        const radius = 0.35 + (i % 5) * 0.28;
        return (
          <mesh key={i} position={[Math.cos(angle) * radius, 0.3, Math.sin(angle) * radius]}>
            <coneGeometry args={[0.06, 0.45, 5]} />
            <meshStandardMaterial color="#79c9a0" />
          </mesh>
        );
      })}
    </group>
  );
}

export function Island({ route, index, locked, selected, onSelect }) {
  const group = useRef();
  const ring = useRef();
  const position = SPOTS[index];

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    const lift = selected ? 0.4 : 0;
    group.current.position.y = position[1] + Math.sin(t * 1.2 + index * 2) * 0.12 + lift;
    group.current.rotation.y = selected ? Math.sin(t * 0.6) * 0.25 : 0;
    ring.current.rotation.z = t * 0.5;
    ring.current.material.emissiveIntensity = selected ? 1.2 : 0.15;
  });

  return (
    <group
      ref={group}
      position={position}
      onClick={(event) => {
        event.stopPropagation();
        onSelect(index);
      }}
      onPointerOver={() => {
        document.body.style.cursor = "pointer";
      }}
      onPointerOut={() => {
        document.body.style.cursor = "auto";
      }}
    >
      <mesh position={[0, -0.6, 0]}>
        <cylinderGeometry args={[1.9, 1.1, 1.2, 6]} />
        <meshStandardMaterial color={locked ? "#3d4a44" : "#6b5a3c"} roughness={0.8} />
      </mesh>
      <mesh position={[0, 0.02, 0]}>
        <cylinderGeometry args={[1.9, 1.9, 0.2, 6]} />
        <meshStandardMaterial color={locked ? "#59655f" : TOP_COLORS[route.id]} roughness={0.85} />
      </mesh>
      <mesh ref={ring} position={[0, 0.16, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[1.55, 0.03, 8, 6]} />
        <meshStandardMaterial color="#e8c675" emissive="#e8c675" emissiveIntensity={0.15} />
      </mesh>
      {!locked && <Decor kind={route.id} />}
      <Html center position={[0, -1.9, 0]} style={{ pointerEvents: "none" }}>
        <div className={selected ? "island-tag island-tag-on" : "island-tag"}>
          {route.name}
          {locked && <small>locked</small>}
        </div>
      </Html>
    </group>
  );
}

export function Marker({ selected }) {
  const group = useRef();
  const target = useRef(new THREE.Vector3());

  useEffect(() => {
    target.current.set(SPOTS[selected][0], 0, SPOTS[selected][2]);
  }, [selected]);

  useFrame(({ clock }, delta) => {
    const g = group.current;
    g.position.x += (target.current.x - g.position.x) * Math.min(1, delta * 5);
    g.position.z += (target.current.z - g.position.z) * Math.min(1, delta * 5);
    g.position.y = 1.5 + Math.abs(Math.sin(clock.elapsedTime * 3)) * 0.55;
    g.rotation.y = Math.sin(clock.elapsedTime * 1.2) * 0.4;
  });

  return (
    <group ref={group} position={[SPOTS[selected][0], 1.5, SPOTS[selected][2]]}>
      <Coin code="INR" scale={0.5} />
    </group>
  );
}

export default function MapScene({ routes, unlocked, selected, onSelect }) {
  return (
    <Canvas camera={{ position: [0, 4.8, 10], fov: 40 }} dpr={[1, 2]} onPointerMissed={() => {}}>
      <Lights />
      {routes.map((route, index) => (
        <Island
          key={route.id}
          route={route}
          index={index}
          locked={index >= unlocked}
          selected={index === selected}
          onSelect={onSelect}
        />
      ))}
      <Marker selected={selected} />
      <Sparkles count={70} scale={[16, 6, 10]} size={3} speed={0.35} color="#e8c675" />
    </Canvas>
  );
}
