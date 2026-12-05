import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import type { ReactElement } from "react";
import type { Group } from "three";
import type { BunkGame } from "../sim/game";

// Visible school bag (hidden once collected), ceiling seen only from inside, and a turning fan.
export function ClassroomExtras({ game }: { game: BunkGame }): ReactElement {
  const bag = useRef<Group>(null);
  const fan = useRef<Group>(null);
  const bagItem = game.level.interactables.find((item) => item.id === "bag");
  useFrame((_, delta) => {
    if (bag.current !== null) {
      bag.current.visible = !game.flags.has("has_bag");
    }
    if (fan.current !== null) {
      fan.current.rotation.y += Math.min(delta, 0.05) * 6;
    }
  });
  return <group>
    {bagItem !== undefined && <group ref={bag} position={[bagItem.at.x, 0, bagItem.at.z]}>
      <mesh castShadow position={[0, 0.25, 0]}><boxGeometry args={[0.42, 0.5, 0.2]} /><meshStandardMaterial color="#1f4fa3" roughness={0.8} /></mesh>
      <mesh castShadow position={[0, 0.16, 0.12]}><boxGeometry args={[0.32, 0.22, 0.06]} /><meshStandardMaterial color="#173b7a" roughness={0.8} /></mesh>
      <mesh position={[0, 0.52, 0]} rotation={[0, 0, Math.PI / 2]}><torusGeometry args={[0.09, 0.02, 6, 12, Math.PI]} /><meshStandardMaterial color="#111" /></mesh>
    </group>}
    <mesh position={[12, 2.6, 2.25]} rotation={[Math.PI / 2, 0, 0]}><planeGeometry args={[24, 4.5]} /><meshStandardMaterial color="#e9e4d8" roughness={0.95} /></mesh>
    <group ref={fan} position={[12, 2.45, 2.25]}>
      <mesh><cylinderGeometry args={[0.08, 0.08, 0.08, 10]} /><meshStandardMaterial color="#666" /></mesh>
      {[0, 2.09, 4.19].map((angle) => <mesh key={angle} rotation={[0, angle, 0]} position={[Math.cos(angle) * 0.35, 0, -Math.sin(angle) * 0.35]}><boxGeometry args={[0.7, 0.01, 0.12]} /><meshStandardMaterial color="#8a8a8a" /></mesh>)}
    </group>
  </group>;
}
