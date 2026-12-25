import { useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Html, Sparkles } from "@react-three/drei";
import Coin from "./Coin.jsx";
import Lights from "./Lights.jsx";
import { prefersStill } from "../game/motion.js";

const CODES = ["USD", "EUR", "INR", "JPY"];

function OrbitCoin({ code, index }) {
	const group = useRef();
	const angle = (index / CODES.length) * Math.PI * 2;

	useFrame(({ clock }) => {
		if (prefersStill()) return;
		const t = clock.elapsedTime;
		group.current.position.y = Math.sin(t * 1.15 + index * 1.7) * 0.18;
		group.current.rotation.z = Math.sin(t * 0.65 + index) * 0.08;
	});

	return (
		<group
			ref={group}
			position={[
				Math.cos(angle) * 3.45,
				0,
				Math.sin(angle) * 3.45,
			]}
			rotation={[0, Math.PI / 2 - angle, 0]}
		>
			<Coin code={code} scale={0.78} />
			<Html
				center
				sprite
				position={[0, 1.08, 0]}
				style={{ pointerEvents: "none" }}
			>
				<div className="coin-plate">{code}</div>
			</Html>
		</group>
	);
}

export function Carousel() {
	const assembly = useRef();
	const hero = useRef();
	const ringA = useRef();
	const ringB = useRef();
	const { camera, pointer, size } = useThree();

	useFrame(({ clock }, delta) => {
		if (prefersStill()) return;
		const t = clock.elapsedTime;
		const narrow = size.width < 640;
		assembly.current.scale.setScalar(narrow ? 0.62 : size.width < 900 ? 0.82 : 1);
		assembly.current.position.set(narrow ? 0.55 : 1.15, narrow ? 1.15 : 0, 0);
		assembly.current.rotation.y += delta * 0.16;
		hero.current.rotation.y = t * 0.38;
		hero.current.rotation.x = Math.sin(t * 0.55) * 0.12;
		hero.current.position.y = 0.15 + Math.sin(t * 1.1) * 0.12;
		hero.current.scale.setScalar(1.28 + Math.sin(t * 1.8) * 0.018);
		ringA.current.rotation.z = t * 0.22;
		ringB.current.rotation.z = -t * 0.34;

		camera.position.x += (pointer.x * 0.45 - camera.position.x) * 0.018;
		camera.position.y += (1.15 + pointer.y * 0.22 - camera.position.y) * 0.018;
		camera.lookAt(1.0, 0.1, 0);
	});

	return (
		<group
			ref={assembly}
			position={[1.15, 0, 0]}
			rotation={[0.08, -0.12, 0]}
		>
			<mesh
				position={[0, -1.55, 0]}
				rotation={[-Math.PI / 2, 0, 0]}
			>
				<circleGeometry args={[5.8, 96]} />
				<meshStandardMaterial
					color="#09271d"
					roughness={0.72}
					metalness={0.12}
				/>
			</mesh>

			{[3.5, 4.25, 5.15].map((radius, index) => (
				<mesh
					key={radius}
					position={[0, -1.52 + index * 0.02, 0]}
					rotation={[Math.PI / 2, 0, 0]}
				>
					<torusGeometry
						args={[radius, index === 0 ? 0.025 : 0.012, 8, 160]}
					/>
					<meshStandardMaterial
						color="#d5b35d"
						emissive="#a67a29"
						emissiveIntensity={
							index === 0 ? 0.45 : 0.18
						}
						metalness={0.9}
						roughness={0.24}
					/>
				</mesh>
			))}

			<group ref={hero} position={[0, 0.15, 0.15]}>
				<Coin code="EUR" scale={1.28} hot />
			</group>

			<mesh
				ref={ringA}
				position={[0, 0.05, 0.05]}
				rotation={[Math.PI / 2, 0.18, 0]}
			>
				<torusGeometry
					args={[2.05, 0.018, 8, 160, Math.PI * 1.58]}
				/>
				<meshStandardMaterial
					color="#f1d47d"
					emissive="#d3a33d"
					emissiveIntensity={1.15}
					metalness={1}
					roughness={0.16}
				/>
			</mesh>
			<mesh
				ref={ringB}
				position={[0, 0.05, 0.05]}
				rotation={[1.15, 0.05, 0]}
			>
				<torusGeometry args={[2.55, 0.014, 8, 160]} />
				<meshStandardMaterial
					color="#c44b32"
					emissive="#8f2618"
					emissiveIntensity={0.75}
					metalness={0.75}
					roughness={0.25}
				/>
			</mesh>

			{CODES.map((code, index) => (
				<OrbitCoin key={code} code={code} index={index} />
			))}
		</group>
	);
}

export default function TitleScene() {
	return (
		<>
			<Canvas
				camera={{ position: [0, 1.15, 10], fov: 38 }}
				dpr={[1, 1.75]}
			>
				<Lights />
				<Carousel />
				<Sparkles
					count={55}
					scale={[14, 7, 10]}
					size={1.5}
					speed={0.22}
					color="#e8c675"
				/>
			</Canvas>
		</>
	);
}
