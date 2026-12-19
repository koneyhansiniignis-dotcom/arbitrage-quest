import { useMemo } from "react";
import * as THREE from "three";
import { creatureFor } from "../game/creatures.js";

const cache = {};

export function coinTexture(code) {
  if (cache[code]) return cache[code];

  const size = 512;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  const half = size / 2;

  const gradient = ctx.createRadialGradient(size * 0.38, size * 0.32, size * 0.04, half, half, half);
  gradient.addColorStop(0, "#f5dd93");
  gradient.addColorStop(0.55, "#cfa64a");
  gradient.addColorStop(1, "#8f6c22");
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.arc(half, half, half, 0, Math.PI * 2);
  ctx.fill();

  ctx.lineWidth = 14;
  ctx.strokeStyle = "rgba(90, 60, 10, 0.5)";
  ctx.beginPath();
  ctx.arc(half, half, half - 26, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = "rgba(90, 60, 10, 0.55)";
  for (let i = 0; i < 56; i += 1) {
    const angle = (i / 56) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(half + Math.cos(angle) * (half - 48), half + Math.sin(angle) * (half - 48), 4, 0, Math.PI * 2);
    ctx.fill();
  }

  [-1, 1].forEach((side) => {
    const x = half + side * size * 0.17;
    const y = size * 0.34;
    ctx.fillStyle = "#1d1405";
    ctx.beginPath();
    ctx.ellipse(x, y, 25, 34, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#fff6d8";
    ctx.beginPath();
    ctx.arc(x - 7, y - 11, 8, 0, Math.PI * 2);
    ctx.fill();
  });

  ctx.fillStyle = "#3a2a0a";
  ctx.font = "bold 200px 'Old Standard TT', Georgia, serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(creatureFor(code).symbol, half, size * 0.66);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  cache[code] = texture;
  return texture;
}

export default function Coin({ code, hot = false, scale = 1, ...props }) {
  const texture = useMemo(() => coinTexture(code), [code]);

  return (
    <group scale={scale} {...props}>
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
      <mesh>
        <torusGeometry args={[0.98, 0.07, 16, 64]} />
        <meshStandardMaterial color="#d6b25a" metalness={1} roughness={0.2} />
      </mesh>
    </group>
  );
}
