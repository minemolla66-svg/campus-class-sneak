import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import type { ReactElement } from "react";
import type { Group } from "three";
import type { BunkGame } from "../sim/game";
import { FOOTBALL_SPOT } from "../sim/football";
import type { ScenePalette } from "./palette";
import { AnimatedPerson, FRIEND_MODELS, FIELDER_MODELS } from "./person";
import { SceneLabel } from "./label";

export function FootballField({ game, palette }: { game: BunkGame; palette: ScenePalette }): ReactElement {
  const ball = useRef<Group>(null);
  const actors = useRef(new Map<number, Group>());
  useFrame(() => {
    const football = game.football;
    if (ball.current !== null) {
      ball.current.position.set(football.ball.x, football.ball.y, football.ball.z);
      ball.current.rotation.x -= football.ball.vz * 0.02;
      ball.current.rotation.z += football.ball.vx * 0.02;
    }
    for (const player of football.players) {
      const group = actors.current.get(player.id);
      if (group !== undefined) {
        group.position.set(player.x, 0, player.z);
        group.rotation.y = player.yaw;
      }
    }
  });
  return <group position={[FOOTBALL_SPOT.x, 0.08, FOOTBALL_SPOT.z]}>
    <mesh position={[0, 0, -5]} rotation-x={-Math.PI / 2} receiveShadow><planeGeometry args={[18, 26]} /><meshStandardMaterial color={palette.grass} roughness={1} /></mesh>
    {[-9, 9].map((x) => <mesh key={x} position={[x, 0.012, -5]}><boxGeometry args={[0.08, 0.02, 26]} /><meshBasicMaterial color={palette.paper} /></mesh>)}
    {[-18, -5, 8].map((z) => <mesh key={z} position={[0, 0.012, z]}><boxGeometry args={[18, 0.02, 0.08]} /><meshBasicMaterial color={palette.paper} /></mesh>)}
    <mesh position={[0, 0.02, -5]} rotation-x={-Math.PI / 2}><ringGeometry args={[2.4, 2.46, 32]} /><meshBasicMaterial color={palette.paper} /></mesh>
    {[-18, 8].map((z) => <group key={z} position={[0, 0, z]} rotation-y={z === 8 ? Math.PI : 0}>
      {[-3, 3].map((x) => <mesh key={x} position={[x, 1.2, 0]}><cylinderGeometry args={[0.07, 0.07, 2.4, 8]} /><meshStandardMaterial color={palette.paper} /></mesh>)}
      <mesh position={[0, 2.4, 0]}><boxGeometry args={[6.15, 0.14, 0.14]} /><meshStandardMaterial color={palette.paper} /></mesh>
      {Array.from({ length: 13 }, (_, index) => <mesh key={`net-${index}`} position={[-3 + index * 0.5, 1.2, -1]}><boxGeometry args={[0.015, 2.4, 0.015]} /><meshBasicMaterial color={palette.paper} /></mesh>)}
      {Array.from({ length: 6 }, (_, index) => <mesh key={`cross-${index}`} position={[0, index * 0.48, -1]}><boxGeometry args={[6, 0.015, 0.015]} /><meshBasicMaterial color={palette.paper} /></mesh>)}
    </group>)}
    {game.football.players.map((player) => <group key={player.id} ref={(group) => { if (group !== null) { actors.current.set(player.id, group); } else { actors.current.delete(player.id); } }} position={[player.x, 0, player.z]}>
      <AnimatedPerson url={player.team === 0 ? FRIEND_MODELS[player.id === 0 ? "rafi" : player.id === 1 ? "fatik" : "motu"] : FIELDER_MODELS[player.id - 3] ?? FRIEND_MODELS.nira} height={1.7} getPose={() => game.football.players[player.id]?.moving === true ? "run" : "idle"} />
      <mesh position={[0, 0.035, 0]} rotation-x={-Math.PI / 2}><ringGeometry args={[0.32, 0.42, 16]} /><meshBasicMaterial color={player.team === 0 ? palette.green : palette.orange} /></mesh>
    </group>)}
    <ActiveMarker game={game} palette={palette} />
    <group ref={ball} position={[0, 0.22, -5]}>
      <mesh castShadow><sphereGeometry args={[0.22, 16, 12]} /><meshStandardMaterial color={palette.paper} roughness={0.7} /></mesh>
      {[0, 1, 2, 3, 4, 5].map((index) => <group key={index} rotation-y={index * Math.PI / 3}><mesh position={[0, 0, 0.205]} rotation-x={Math.PI / 2}><cylinderGeometry args={[0.08, 0.08, 0.035, 5]} /><meshStandardMaterial color={palette.ink} /></mesh></group>)}
    </group>
    <group position={[0, 0, -21]}><SceneLabel text="ফুটবল মাঠ" background={palette.green} foreground={palette.paper} y={3.3} /></group>
  </group>;
}

function ActiveMarker({ game, palette }: { game: BunkGame; palette: ScenePalette }): ReactElement {
  const marker = useRef<Group>(null);
  useFrame(() => {
    const player = game.football.players[game.football.active];
    if (marker.current !== null && player !== undefined) {
      marker.current.position.set(player.x, 2.2, player.z);
    }
  });
  return <group ref={marker}><mesh rotation-z={Math.PI}><coneGeometry args={[0.18, 0.35, 3]} /><meshBasicMaterial color={palette.yellow} /></mesh></group>;
}
