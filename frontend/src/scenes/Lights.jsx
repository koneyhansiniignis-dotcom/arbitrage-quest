import { Environment, Lightformer } from "@react-three/drei";

export default function Lights({ fogColor = "#0b2c22" }) {
  return (
    <>
      <color attach="background" args={[fogColor]} />
      <fog attach="fog" args={[fogColor, 12, 28]} />
      <ambientLight intensity={0.5} />
      <directionalLight position={[5, 7, 5]} intensity={1.7} />
      <pointLight position={[-5, -1, 4]} intensity={40} color="#ff8a6b" />
      <Environment resolution={256}>
        <Lightformer form="rect" intensity={2.2} position={[0, 5, -4]} scale={[10, 3, 1]} />
        <Lightformer form="rect" intensity={1.4} position={[-6, 0, 3]} scale={[3, 6, 1]} color="#ffd9a0" />
        <Lightformer form="ring" intensity={1.2} position={[5, 1, 4]} scale={3} color="#ff8a6b" />
      </Environment>
    </>
  );
}
