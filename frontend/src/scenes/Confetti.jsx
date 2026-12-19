import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";

const COUNT = 80;

export default function Confetti({ burst }) {
  const mesh = useRef();
  const pieces = useRef([]);
  const dummy = useMemo(() => new THREE.Object3D(), []);

  useEffect(() => {
    if (!burst) {
      pieces.current = [];
      return;
    }
    pieces.current = Array.from({ length: COUNT }, () => ({
      position: new THREE.Vector3(...burst.origin),
      velocity: new THREE.Vector3((Math.random() - 0.5) * 6, 3 + Math.random() * 5, (Math.random() - 0.5) * 6),
      angle: new THREE.Vector3(Math.random() * 6, Math.random() * 6, Math.random() * 6),
      spin: new THREE.Vector3(Math.random() * 8, Math.random() * 8, Math.random() * 8),
      size: 0.6 + Math.random() * 0.8,
    }));
  }, [burst]);

  useFrame((_, delta) => {
    const target = mesh.current;
    if (!target) return;
    for (let i = 0; i < COUNT; i += 1) {
      const piece = pieces.current[i];
      if (!piece) {
        dummy.scale.setScalar(0);
      } else {
        piece.velocity.y -= 9 * delta;
        piece.position.addScaledVector(piece.velocity, delta);
        piece.angle.addScaledVector(piece.spin, delta);
        dummy.position.copy(piece.position);
        dummy.rotation.set(piece.angle.x, piece.angle.y, piece.angle.z);
        dummy.scale.setScalar(piece.position.y > -4 ? piece.size : 0);
      }
      dummy.updateMatrix();
      target.setMatrixAt(i, dummy.matrix);
    }
    target.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={mesh} args={[null, null, COUNT]} frustumCulled={false}>
      <cylinderGeometry args={[0.14, 0.14, 0.04, 16]} />
      <meshStandardMaterial color="#d9a441" metalness={1} roughness={0.25} />
    </instancedMesh>
  );
}
