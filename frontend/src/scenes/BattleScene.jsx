import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Html, MeshDistortMaterial, Sparkles } from "@react-three/drei";
import Coin from "./Coin.jsx";
import Confetti from "./Confetti.jsx";
import Lights from "./Lights.jsx";

const HOME = new THREE.Vector3(-2.2, 1.1, 2.2);
const ENEMY = new THREE.Vector3(2.7, 1.5, -3);

const ease = {
  inOut: (k) => (k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2),
  outBack: (k) => {
    const c1 = 1.70158;
    const c3 = c1 + 1;
    return 1 + c3 * Math.pow(k - 1, 3) + c1 * Math.pow(k - 1, 2);
  },
};

function Platform({ position, radius }) {
  return (
    <group position={position}>
      <mesh position={[0, -0.15, 0]}>
        <cylinderGeometry args={[radius, radius + 0.25, 0.3, 48]} />
        <meshStandardMaterial color="#b08a3a" metalness={0.9} roughness={0.35} />
      </mesh>
      <mesh position={[0, 0.01, 0]}>
        <cylinderGeometry args={[radius - 0.12, radius - 0.12, 0.05, 48]} />
        <meshStandardMaterial color="#133f31" roughness={0.9} />
      </mesh>
      <mesh position={[0, 0.06, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[radius - 0.35, 0.02, 8, 96]} />
        <meshStandardMaterial color="#e8c675" emissive="#e8c675" emissiveIntensity={0.6} />
      </mesh>
    </group>
  );
}

function Floor() {
  const rings = useRef();
  useFrame((_, delta) => {
    rings.current.rotation.z += delta * 0.04;
  });
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.4, 0]}>
        <circleGeometry args={[40, 64]} />
        <meshStandardMaterial color="#071c15" roughness={1} />
      </mesh>
      <group ref={rings} rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.38, 0]}>
        {[6, 9, 13].map((radius) => (
          <mesh key={radius}>
            <torusGeometry args={[radius, 0.02, 8, 160]} />
            <meshStandardMaterial color="#8a6c2c" metalness={1} roughness={0.4} />
          </mesh>
        ))}
      </group>
    </group>
  );
}

function Shards() {
  const group = useRef();
  useFrame(({ clock }) => {
    group.current.rotation.y = clock.elapsedTime * 0.9;
    group.current.rotation.x = Math.sin(clock.elapsedTime * 0.7) * 0.4;
  });
  return (
    <group ref={group}>
      {Array.from({ length: 8 }, (_, i) => {
        const angle = (i / 8) * Math.PI * 2;
        return (
          <mesh key={i} position={[Math.cos(angle) * 1.9, Math.sin(i * 1.7) * 0.6, Math.sin(angle) * 1.9]} rotation={[i, i * 2, 0]}>
            <boxGeometry args={[0.22, 0.22, 0.22]} />
            <meshStandardMaterial color="#e0492f" emissive="#c0341c" emissiveIntensity={0.9} />
          </mesh>
        );
      })}
    </group>
  );
}

export function Actors({ current, enemy, enemyHp, cue }) {
  const clock = useThree((state) => state.clock);
  const cueRef = useRef({ name: "idle", t0: 0 });
  const enemyGone = useRef(false);
  const player = useRef();
  const glow = useRef();
  const foe = useRef();
  const foeBody = useRef();
  const foeMaterial = useRef();
  const foeScale = useRef(0.0001);
  const [shown, setShown] = useState(current);
  const [burst, setBurst] = useState(null);
  const [confetti, setConfetti] = useState(null);

  useEffect(() => {
    cueRef.current = { name: cue.name, t0: clock.elapsedTime };
    const timers = [];
    if (cue.name === "trade") timers.push(setTimeout(() => setShown(current), 260));
    else setShown(current);
    if (cue.name === "strike") timers.push(setTimeout(() => setBurst({ id: Math.random(), at: ENEMY.toArray() }), 700));
    if (cue.name === "faintEnemy") {
      enemyGone.current = true;
      setBurst({ id: Math.random(), at: ENEMY.toArray() });
    }
    if (cue.name === "victory") setConfetti({ id: Math.random(), origin: [0, 3.5, 0] });
    return () => timers.forEach(clearTimeout);
  }, [cue.id]);

  useEffect(() => {
    if (cueRef.current.name !== "trade") setShown(current);
  }, [current]);

  useEffect(() => {
    if (!burst) return undefined;
    const timer = setTimeout(() => setBurst(null), 1400);
    return () => clearTimeout(timer);
  }, [burst]);

  useFrame(({ clock: c, camera }, delta) => {
    const now = c.elapsedTime;
    const { name, t0 } = cueRef.current;
    const t = now - t0;

    let x = HOME.x;
    let y = HOME.y + Math.sin(now * 2) * 0.08;
    let z = HOME.z;
    let rx = 0;
    let ry = Math.sin(now * 0.8) * 0.35 + 0.35;
    let rz = 0;
    let s = 1;
    let hurt = 0;
    let shake = 0;

    if (name === "enter") {
      const k = Math.min(t / 0.9, 1);
      s = Math.max(ease.outBack(k), 0.0001);
      y += (1 - k) * 1.6;
      ry += (1 - k) * Math.PI * 4;
    } else if (name === "trade") {
      const k = Math.min(t / 0.7, 1);
      rx = k * Math.PI * 2;
      y += Math.sin(k * Math.PI) * 1.0;
      s = 1 + Math.sin(k * Math.PI) * 0.15;
    } else if (name === "strike") {
      const k = Math.min(t / 1.5, 1);
      let p;
      if (k < 0.45) p = ease.inOut(k / 0.45);
      else if (k < 0.55) p = 1;
      else p = 1 - ease.inOut((k - 0.55) / 0.45);
      x = HOME.x + (ENEMY.x - 1.4 - HOME.x) * p;
      z = HOME.z + (ENEMY.z + 1.4 - HOME.z) * p;
      y += Math.sin(p * Math.PI) * 0.9 + p * 0.5;
      ry += p * Math.PI * 6;
      if (t > 0.68 && t < 0.95) shake = 0.12;
    } else if (name === "hurt") {
      const k = Math.min(t / 0.7, 1);
      x += Math.sin(t * 50) * 0.14 * (1 - k);
      hurt = 1 - k;
      if (k < 1) shake = 0.1 * (1 - k);
    } else if (name === "faintPlayer") {
      const k = Math.min(t / 1.2, 1);
      rz = (k * Math.PI) / 2;
      y -= k * 0.8;
      s = 1 - 0.3 * k;
    } else if (name === "victory") {
      y += Math.abs(Math.sin(t * 5)) * 0.5;
      ry += t * 3;
    } else if (name === "peek") {
      const k = Math.min(t / 1.2, 1);
      ry += Math.sin(k * Math.PI) * Math.PI * 2;
      y += Math.sin(k * Math.PI) * 0.4;
    }

    player.current.position.set(x, y, z);
    player.current.rotation.set(rx, ry, rz);
    player.current.scale.setScalar(s);
    glow.current.material.opacity = hurt * 0.55;

    const target = enemyGone.current ? 0 : 0.5 + 0.5 * (enemyHp / 100);
    foeScale.current += (target - foeScale.current) * Math.min(1, delta * 4);
    let ex = ENEMY.x;
    let ey = ENEMY.y + Math.sin(now * 1.6) * 0.15;
    let es = foeScale.current;
    let spin = now * 0.5;
    let flash = 0;

    if (name === "enter") {
      const k = Math.min(t / 0.9, 1);
      es *= Math.max(ease.outBack(k), 0.0001);
      ey += (1 - k) * 1.2;
    } else if (name === "strike" && t > 0.7 && t < 1.2) {
      ex += Math.sin(t * 60) * 0.18;
      flash = 1 - (t - 0.7) / 0.5;
    } else if (name === "faintEnemy") {
      const k = Math.min(t / 1.4, 1);
      es *= 1 - k;
      spin += k * 18;
      ey += k * 1.2;
    }
    if (enemyGone.current && name !== "faintEnemy") es = 0.0001;

    foe.current.position.set(ex, ey, ENEMY.z);
    foe.current.scale.setScalar(Math.max(es, 0.0001));
    foeBody.current.rotation.y = spin;
    if (foeMaterial.current) {
      foeMaterial.current.emissiveIntensity = 0.5 + Math.sin(now * 4) * 0.2 + flash * 3;
      foeMaterial.current.emissive.set(flash > 0.05 ? "#ffffff" : "#8a1f12");
    }

    camera.position.set(-3.2 + Math.sin(now * 0.3) * 0.3 + (Math.random() - 0.5) * shake, 2.6 + (Math.random() - 0.5) * shake, 7.2);
    camera.lookAt(1.0, 1.0, -1);
  });

  return (
    <>
      <group ref={player}>
        <Coin code={shown} />
        <mesh ref={glow}>
          <sphereGeometry args={[1.25, 24, 24]} />
          <meshBasicMaterial color="#ff3b2a" transparent opacity={0} depthWrite={false} />
        </mesh>
      </group>

      <group ref={foe}>
        <group ref={foeBody}>
          {enemy === "glitch" ? (
            <>
              <mesh>
                <icosahedronGeometry args={[1.25, 4]} />
                <MeshDistortMaterial
                  ref={foeMaterial}
                  color="#b8321f"
                  emissive="#8a1f12"
                  emissiveIntensity={0.6}
                  distort={0.45}
                  speed={3}
                  roughness={0.25}
                  metalness={0.4}
                />
              </mesh>
              <Shards />
            </>
          ) : (
            <mesh>
              <sphereGeometry args={[1.25, 48, 48]} />
              <meshStandardMaterial ref={foeMaterial} color="#86bba0" emissive="#2d6b52" emissiveIntensity={0.4} roughness={0.5} />
            </mesh>
          )}
        </group>
        {enemy === "glitch" ? (
          <>
            {[-0.42, 0.42].map((side) => (
              <group key={side} position={[side, 0.3, 1.05]}>
                <mesh>
                  <sphereGeometry args={[0.22, 16, 16]} />
                  <meshStandardMaterial color="#ffffff" emissive="#ffffff" emissiveIntensity={0.5} />
                </mesh>
                <mesh position={[0, 0, 0.14]}>
                  <sphereGeometry args={[0.1, 12, 12]} />
                  <meshStandardMaterial color="#111111" />
                </mesh>
              </group>
            ))}
          </>
        ) : (
          <>
            {[-0.42, 0.42].map((side) => (
              <mesh key={side} position={[side, 0.25, 1.15]}>
                <boxGeometry args={[0.36, 0.05, 0.05]} />
                <meshStandardMaterial color="#12372a" />
              </mesh>
            ))}
            <Html center position={[1.3, 1.5, 0]} style={{ pointerEvents: "none" }}>
              <div className="zzz">
                <span>Z</span>
                <span>z</span>
                <span>z</span>
              </div>
            </Html>
          </>
        )}
      </group>

      {burst && <Sparkles key={burst.id} position={burst.at} count={60} scale={3} size={9} speed={3} color="#ffd7a0" />}
      <Confetti burst={confetti} />
    </>
  );
}

export default function BattleScene({ current, enemy, enemyHp, cue }) {
  return (
    <Canvas camera={{ position: [-3.2, 2.6, 7.2], fov: 42 }} dpr={[1, 2]}>
      <Lights />
      <Floor />
      <Platform position={[HOME.x, 0, HOME.z]} radius={2.1} />
      <Platform position={[ENEMY.x, 0, ENEMY.z]} radius={2.4} />
      <Actors current={current} enemy={enemy} enemyHp={enemyHp} cue={cue} />
      <Sparkles count={60} scale={[14, 6, 14]} size={3} speed={0.3} color="#e8c675" />
    </Canvas>
  );
}
