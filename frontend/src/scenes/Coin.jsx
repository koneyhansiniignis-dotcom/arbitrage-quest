import { useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { creatureFor } from "../game/creatures.js";
import { prefersStill } from "../game/motion.js";

const cache = {};

export function coinTexture(code) {
  if (cache[code]) return cache[code];

  const size = 512;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  const half = size / 2;

  const gradient = ctx.createRadialGradient(size * 0.36, size * 0.28, size * 0.02, half, half, half);
  gradient.addColorStop(0, "#fff0a8");
  gradient.addColorStop(0.44, "#f2cf68");
  gradient.addColorStop(0.78, "#d6a94a");
  gradient.addColorStop(1, "#9b7529");
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.arc(half, half, half - 3, 0, Math.PI * 2);
  ctx.fill();

  ctx.lineWidth = 12;
  ctx.strokeStyle = "#5f4815";
  ctx.beginPath();
  ctx.arc(half, half, half - 28, 0, Math.PI * 2);
  ctx.stroke();

  ctx.lineWidth = 4;
  ctx.strokeStyle = "rgba(95, 72, 21, 0.72)";
  ctx.beginPath();
  ctx.arc(half, half, half - 48, 0, Math.PI * 2);
  ctx.stroke();

  ctx.save();
  ctx.translate(half, half);
  ctx.strokeStyle = "rgba(95, 72, 21, 0.48)";
  ctx.lineWidth = 3;
  for (let i = -3; i <= 3; i += 1) {
    ctx.beginPath();
    ctx.moveTo(-210, i * 42 - 32);
    ctx.quadraticCurveTo(-25, i * 42 - 72, 210, i * 42 - 20);
    ctx.stroke();
  }
  ctx.restore();

  ctx.save();
  ctx.translate(half, half);
  ctx.fillStyle = "#5f4815";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = "bold 176px Georgia, serif";
  ctx.fillText(creatureFor(code).symbol, 0, 42);

  ctx.font = "bold 34px Georgia, serif";
  ctx.letterSpacing = "8px";
  ctx.fillText(code, 0, -174);

  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(-82, 174);
  ctx.quadraticCurveTo(0, 208, 82, 174);
  ctx.stroke();
  ctx.restore();

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  cache[code] = texture;
  return texture;
}

export default function Coin({ code, hot = false, scale = 1, ...props }) {
  const texture = useMemo(() => coinTexture(code), [code]);
  const bodyRef = useRef();
  const leftEyeRef = useRef();
  const rightEyeRef = useRef();
  const phase = useMemo(() => (code ? code.charCodeAt(0) * 0.7 : 0), [code]);

  useFrame(({ clock }) => {
    if (prefersStill() || !bodyRef.current) return;
    const t = clock.elapsedTime + phase;
    const breathe = 1 + Math.sin(t * 2.4) * 0.025;
    const bounce = Math.abs(Math.sin(t * 1.8)) * 0.06;
    bodyRef.current.scale.set(breathe, 2 - breathe, 1);
    bodyRef.current.position.y = bounce;

    // Periodic natural blink every ~4 seconds
    const blinkCycle = t % 4.2;
    const eyeScaleY = blinkCycle > 4.02 ? 0.12 : 1;
    if (leftEyeRef.current && rightEyeRef.current) {
      leftEyeRef.current.scale.y = eyeScaleY;
      rightEyeRef.current.scale.y = eyeScaleY;
    }
  });

  return (
    <group scale={scale} {...props}>
      <group ref={bodyRef}>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[1, 1, 0.22, 64]} />
          <meshStandardMaterial
            color="#b08a3a"
            metalness={0.9}
            roughness={0.3}
            emissive={hot ? "#8a2a12" : "#000000"}
            emissiveIntensity={hot ? 0.5 : 0}
          />
        </mesh>
        <mesh position={[0, 0, 0.115]}>
          <circleGeometry args={[0.93, 64]} />
          <meshStandardMaterial map={texture} metalness={0.55} roughness={0.35} />
        </mesh>
        <mesh position={[0, 0, -0.115]} rotation={[0, Math.PI, 0]}>
          <circleGeometry args={[0.93, 64]} />
          <meshStandardMaterial map={texture} metalness={0.55} roughness={0.35} />
        </mesh>
        {/* Expressive living eyes */}
        <mesh ref={leftEyeRef} position={[-0.28, 0.22, 0.13]}>
          <sphereGeometry args={[0.075, 16, 16]} />
          <meshStandardMaterial color="#2b1e08" roughness={0.2} metalness={0.1} />
        </mesh>
        <mesh ref={rightEyeRef} position={[0.28, 0.22, 0.13]}>
          <sphereGeometry args={[0.075, 16, 16]} />
          <meshStandardMaterial color="#2b1e08" roughness={0.2} metalness={0.1} />
        </mesh>
        <mesh>
        <torusGeometry args={[0.98, 0.07, 16, 64]} />
        <meshStandardMaterial color="#e0be61" metalness={1} roughness={0.18} />
      </mesh>
      <mesh position={[0, 0, 0.126]}>
        <torusGeometry args={[0.78, 0.018, 8, 64]} />
        <meshStandardMaterial color="#8f7028" metalness={0.85} roughness={0.28} />
      </mesh>
      {Array.from({ length: 44 }, (_, index) => {
        const angle = (index / 44) * Math.PI * 2;
        return (
          <mesh
            key={index}
            position={[Math.cos(angle) * 1.02, Math.sin(angle) * 1.02, 0]}
            rotation={[0, 0, angle]}
          >
            <boxGeometry args={[0.018, 0.16, 0.23]} />
            <meshStandardMaterial color="#a38336" metalness={0.9} roughness={0.32} />
          </mesh>
        );
      })}
      </group>
    </group>
  );
}
