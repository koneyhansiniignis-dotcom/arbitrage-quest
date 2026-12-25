import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { Canvas, useFrame } from "@react-three/fiber";
import { Html, Sparkles } from "@react-three/drei";
import Coin from "./Coin.jsx";
import Lights from "./Lights.jsx";
import { prefersStill } from "../game/motion.js";

// Winding path climbing from bottom-left (-16, 0, 3.2) to top-right (16, 3.6, -3.2)
const SPOTS = [
  [-16, 0.0, 3.2],
  [-12, 0.45, 2.1],
  [-8, 0.9, 1.8],
  [-4, 1.35, 0.6],
  [0, 1.8, 0.2],
  [4, 2.25, -0.8],
  [8, 2.7, -1.6],
  [12, 3.15, -2.4],
  [16, 3.6, -3.2],
];

const REGION_COLORS = {
  "Fair Meadow": "#4f8a5b",
  "Glitch Gulch": "#a45836",
  "Wild Forest": "#1e5954",
};

function WindingPath({ unlocked }) {
  const curve = useMemo(
    () => new THREE.CatmullRomCurve3(SPOTS.map(([x, y, z]) => new THREE.Vector3(x, y - 0.12, z))),
    []
  );
  const fullGeo = useMemo(() => new THREE.TubeGeometry(curve, 140, 0.14, 8, false), [curve]);

  return (
    <group>
      <mesh geometry={fullGeo}>
        <meshStandardMaterial color="#3c4942" roughness={0.95} transparent opacity={0.45} />
      </mesh>
      {SPOTS.slice(0, Math.max(0, unlocked - 1)).map((spot, idx) => {
        const next = SPOTS[idx + 1];
        const seg = new THREE.CatmullRomCurve3([
          new THREE.Vector3(spot[0], spot[1] - 0.09, spot[2]),
          new THREE.Vector3((spot[0] + next[0]) / 2, (spot[1] + next[1]) / 2 + 0.06, (spot[2] + next[2]) / 2),
          new THREE.Vector3(next[0], next[1] - 0.09, next[2]),
        ]);
        return (
          <mesh key={idx}>
            <tubeGeometry args={[seg, 20, 0.16, 8, false]} />
            <meshStandardMaterial color="#e8c675" emissive="#8a6c28" emissiveIntensity={0.4} roughness={0.45} />
          </mesh>
        );
      })}
    </group>
  );
}

function ContinuousLandscape() {
  const stream = useMemo(
    () =>
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(-22, -0.5, 4.8),
        new THREE.Vector3(-15, -0.35, 3.8),
        new THREE.Vector3(-9, -0.25, 4.2),
        new THREE.Vector3(-4, -0.2, 3.1),
      ]),
    []
  );
  const waterGeo = useMemo(() => new THREE.TubeGeometry(stream, 64, 0.36, 8, false), [stream]);

  return (
    <group>
      {/* Continuous sloped ground plane */}
      <mesh rotation={[-Math.PI / 2, 0, -0.09]} position={[0, -0.8, 0]}>
        <planeGeometry args={[60, 26]} />
        <meshStandardMaterial color="#244f3a" roughness={0.96} />
      </mesh>

      {/* Region 1: Fair Meadow (soft greens, stream, butterflies) */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-12, -0.75, 2.2]}>
        <circleGeometry args={[9, 32]} />
        <meshStandardMaterial color="#3c7a4c" roughness={0.95} />
      </mesh>
      <mesh geometry={waterGeo}>
        <meshPhysicalMaterial color="#4ca6a0" emissive="#1c5954" emissiveIntensity={0.3} roughness={0.15} transparent opacity={0.88} />
      </mesh>

      {/* Region 2: Glitch Gulch (rust & amber cliffs, flickering rocks) */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.3, 0]}>
        <circleGeometry args={[8.5, 32]} />
        <meshStandardMaterial color="#7d4329" roughness={0.95} />
      </mesh>
      {[
        [-3.2, 1.5, -2.6, 1.8],
        [1.8, 1.9, -2.9, 2.3],
        [4.5, 2.3, 2.2, 1.6],
      ].map(([x, y, z, h], i) => (
        <mesh key={i} position={[x, y + h / 2 - 0.5, z]}>
          <coneGeometry args={[0.9, h, 6]} />
          <meshStandardMaterial color="#592c1b" emissive="#b84a27" emissiveIntensity={i === 1 ? 0.35 : 0.1} roughness={0.8} />
        </mesh>
      ))}

      {/* Region 3: Wild Forest (deep teal, giant trees, fireflies) */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[12, 1.8, -2.2]}>
        <circleGeometry args={[9.5, 32]} />
        <meshStandardMaterial color="#184742" roughness={0.95} />
      </mesh>
      {[
        [9.2, 2.5, -4.4],
        [13.4, 3.0, -4.8],
        [16.8, 3.4, -5.2],
        [11.0, 2.8, 0.4],
      ].map(([x, y, z], i) => (
        <group key={i} position={[x, y, z]}>
          <mesh position={[0, 0.9, 0]}>
            <cylinderGeometry args={[0.2, 0.3, 1.8, 8]} />
            <meshStandardMaterial color="#3b2818" />
          </mesh>
          <mesh position={[0, 2.2, 0]}>
            <coneGeometry args={[1.1, 2.2, 7]} />
            <meshStandardMaterial color="#144d46" roughness={0.85} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

export function MarkerNode({ route, index, locked, completed, stars, selected, onSelect }) {
  const ringRef = useRef();
  const mistRef = useRef();
  const pos = SPOTS[index] || [0, 0, 0];
  const color = REGION_COLORS[route.region] || "#4f8a5b";

  useFrame(({ clock }) => {
    if (prefersStill()) return;
    const t = clock.elapsedTime;
    if (ringRef.current) {
      ringRef.current.rotation.z = t * 0.6;
      const pulse = !locked && !completed ? 0.6 + Math.sin(t * 3 + index) * 0.4 : selected ? 1.1 : 0.25;
      ringRef.current.material.emissiveIntensity = pulse;
    }
    if (mistRef.current) {
      mistRef.current.position.y = 0.6 + Math.sin(t * 1.4 + index) * 0.12;
    }
  });

  return (
    <group
      position={pos}
      onClick={(e) => {
        e.stopPropagation();
        onSelect(index);
      }}
      onPointerOver={() => {
        document.body.style.cursor = "pointer";
      }}
      onPointerOut={() => {
        document.body.style.cursor = "auto";
      }}
    >
      {/* Marker base */}
      <mesh position={[0, 0.04, 0]}>
        <cylinderGeometry args={[0.95, 1.1, 0.22, 24]} />
        <meshStandardMaterial color={locked ? "#47524d" : color} roughness={0.85} />
      </mesh>
      <mesh ref={ringRef} position={[0, 0.17, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[1.02, 0.045, 8, 28]} />
        <meshStandardMaterial color={completed ? "#9ce8cf" : "#f3d27a"} emissive={completed ? "#4ec9a0" : "#f3d27a"} emissiveIntensity={0.4} />
      </mesh>

      {/* Locked: moving mist + opponent shadow */}
      {locked && (
        <group ref={mistRef} position={[0, 0.6, 0]}>
          <mesh>
            <sphereGeometry args={[0.75, 16, 12]} />
            <meshStandardMaterial color="#8fa89d" transparent opacity={0.32} roughness={1} />
          </mesh>
          <mesh position={[0, 0.1, 0]}>
            <octahedronGeometry args={[0.32]} />
            <meshStandardMaterial color="#1f2925" transparent opacity={0.55} />
          </mesh>
        </group>
      )}

      {/* Open (not yet completed): flag */}
      {!locked && !completed && (
        <group position={[0.45, 0.18, 0]}>
          <mesh position={[0, 0.45, 0]}>
            <cylinderGeometry args={[0.03, 0.03, 0.9, 6]} />
            <meshStandardMaterial color="#e8c675" />
          </mesh>
          <mesh position={[0.2, 0.72, 0]}>
            <boxGeometry args={[0.38, 0.24, 0.03]} />
            <meshStandardMaterial color="#e0492f" emissive="#c0341c" emissiveIntensity={0.4} />
          </mesh>
        </group>
      )}

      {/* Completed: lit lantern + 0..3 stars */}
      {completed && (
        <group position={[0, 0.65, 0]}>
          <pointLight color="#f3d27a" intensity={1.0} distance={3.5} />
          <mesh position={[-0.5, -0.25, 0]}>
            <boxGeometry args={[0.16, 0.24, 0.16]} />
            <meshStandardMaterial color="#f5d576" emissive="#e0a82e" emissiveIntensity={1.1} />
          </mesh>
          {Array.from({ length: stars }, (_, sIdx) => (
            <mesh key={sIdx} position={[(sIdx - (stars - 1) / 2) * 0.36, 0.35, 0]}>
              <octahedronGeometry args={[0.13]} />
              <meshStandardMaterial color="#f5d576" emissive="#d9a432" emissiveIntensity={0.9} />
            </mesh>
          ))}
        </group>
      )}

      <Html center position={[0, -1.1, 0]} style={{ pointerEvents: "none" }}>
        <div className={selected ? "island-tag island-tag-on" : "island-tag"}>
          {route.name}
          {locked && <small>locked</small>}
        </div>
      </Html>
    </group>
  );
}

export function PlayerCoin({ selected }) {
  const group = useRef();
  const target = useRef(new THREE.Vector3());

  useEffect(() => {
    const s = SPOTS[selected] || SPOTS[0];
    target.current.set(s[0], s[1], s[2]);
  }, [selected]);

  useFrame(({ clock }, delta) => {
    if (!group.current) return;
    const g = group.current;
    if (prefersStill()) {
      g.position.set(target.current.x, target.current.y + 0.9, target.current.z);
      g.scale.set(1, 1, 1);
      return;
    }
    const dx = target.current.x - g.position.x;
    const dz = target.current.z - g.position.z;
    const dist = Math.hypot(dx, dz);
    g.position.x += dx * Math.min(1, delta * 5);
    g.position.z += dz * Math.min(1, delta * 5);

    const hop = dist > 0.08 ? Math.abs(Math.sin(clock.elapsedTime * 9)) * 0.65 : Math.abs(Math.sin(clock.elapsedTime * 2.5)) * 0.15;
    g.position.y = target.current.y + 0.85 + hop;

    // Squash & stretch on landing
    const stretch = 1 + hop * 0.15;
    g.scale.set(2 - stretch, stretch, 1);
  });

  return (
    <group ref={group} position={[SPOTS[0][0], SPOTS[0][1] + 0.9, SPOTS[0][2]]}>
      <Coin code="USD" scale={0.44} />
    </group>
  );
}

function CameraRig({ selected, dragOffset }) {
  useFrame(({ camera, size }, delta) => {
    const s = SPOTS[selected] || SPOTS[0];
    const isNarrow = size.width < 640;
    const targetX = s[0] + dragOffset;
    const targetY = s[1] + (isNarrow ? 5.8 : 4.8);
    const targetZ = s[2] + (isNarrow ? 12.5 : 9.8);
    if (prefersStill()) {
      camera.position.set(targetX, targetY, targetZ);
      camera.lookAt(targetX, s[1] + 0.4, s[2]);
      return;
    }
    camera.position.x += (targetX - camera.position.x) * Math.min(1, delta * 4);
    camera.position.y += (targetY - camera.position.y) * Math.min(1, delta * 4);
    camera.position.z += (targetZ - camera.position.z) * Math.min(1, delta * 4);
    camera.lookAt(camera.position.x, s[1] + 0.4, s[2]);
  });
  return null;
}

export default function MapScene({ routes, unlocked, selected, stars = {}, onSelect }) {
  const [dragOffset, setDragOffset] = useState(0);
  const dragging = useRef(false);
  const lastX = useRef(0);

  return (
    <div
      style={{ width: "100%", height: "100%" }}
      onPointerDown={(e) => {
        dragging.current = true;
        lastX.current = e.clientX;
      }}
      onPointerMove={(e) => {
        if (!dragging.current) return;
        const dx = e.clientX - lastX.current;
        lastX.current = e.clientX;
        setDragOffset((prev) => Math.max(-10, Math.min(10, prev - dx * 0.02)));
      }}
      onPointerUp={() => {
        dragging.current = false;
      }}
      onWheel={(e) => {
        setDragOffset((prev) => Math.max(-10, Math.min(10, prev + e.deltaY * 0.01)));
      }}
    >
      <Canvas camera={{ position: [-16, 4.8, 12], fov: 42 }} dpr={[1, 2]}>
        <CameraRig selected={selected} dragOffset={dragOffset} />
        <Lights />
        <ContinuousLandscape />
        <WindingPath unlocked={unlocked} />
        {routes.map((route, index) => (
          <MarkerNode
            key={route.id}
            route={route}
            index={index}
            locked={index >= unlocked}
            completed={index < unlocked - 1 || (stars[route.id] || 0) > 0}
            stars={stars[route.id] || 0}
            selected={index === selected}
            onSelect={(idx) => {
              setDragOffset(0);
              onSelect(idx);
            }}
          />
        ))}
        <PlayerCoin selected={selected} />
        {!prefersStill() && (
          <>
            <Sparkles count={24} position={[-12, 1.5, 2]} scale={[12, 3, 6]} size={2.2} speed={0.3} color="#f5e79e" />
            <Sparkles count={28} position={[12, 3.5, -2]} scale={[12, 4, 6]} size={2.4} speed={0.25} color="#8ef0d4" />
          </>
        )}
      </Canvas>
    </div>
  );
}
