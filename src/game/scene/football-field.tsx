import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import type { ReactElement } from "react";
import type { Group } from "three";
import type { BunkGame } from "../sim/game";
import { FOOTBALL_SPOT } from "../sim/football";
import type { ScenePalette } from "./palette";
import { CityPedestrian } from "./city-environment";
import { SceneLabel } from "./label";

export function FootballField({ game, palette }: { game: BunkGame; palette: ScenePalette }): ReactElement {
  const ball = useRef<Group>(null);
  const keeper = useRef<Group>(null);
  const matchBall = useRef<Group>(null);
  const matchPlayer = useRef<Group>(null);
  const matchTeammates = useRef<Array<Group | null>>([]);
  const matchOpponents = useRef<Array<Group | null>>([]);
  useFrame(() => {
    const football = game.football;
    if (game.mode === "football3v3") {
      const match = game.footballMatch;
      if (matchBall.current !== null) {
        matchBall.current.position.set(match.ball.position.x, match.ball.position.y, match.ball.position.z);
      }
      if (matchPlayer.current !== null) {
        matchPlayer.current.position.set(match.player.position.x, 0, match.player.position.z);
      }
      match.teammates.forEach((player, index) => {
        const group = matchTeammates.current[index];
        if (group !== null && group !== undefined) {
          group.position.set(player.position.x, 0, player.position.z);
        }
      });
      match.opponents.forEach((player, index) => {
        const group = matchOpponents.current[index];
        if (group !== null && group !== undefined) {
          group.position.set(player.position.x, 0, player.position.z);
        }
      });
    }
    if (ball.current !== null) {
      const progress = football.shooting ? football.flight : 0;
      ball.current.position.set(football.shotX * progress, 0.22 + Math.sin(progress * Math.PI) * 1.2, -progress * 10);
      ball.current.rotation.x = -progress * 20;
    }
    if (keeper.current !== null) {
      keeper.current.position.x = football.shooting ? football.shotKeeper : football.keeper;
    }
  });
  return <group position={[FOOTBALL_SPOT.x, 0.08, FOOTBALL_SPOT.z]}>
    <mesh position={[0, 0, -5]} rotation-x={-Math.PI / 2} receiveShadow><planeGeometry args={[18, 26]} /><meshStandardMaterial color={palette.grass} roughness={1} /></mesh>
    {[-9, 9].map((x) => <mesh key={x} position={[x, 0.012, -5]}><boxGeometry args={[0.08, 0.02, 26]} /><meshBasicMaterial color={palette.paper} /></mesh>)}
    {[-18, 8].map((z) => <mesh key={z} position={[0, 0.012, z]}><boxGeometry args={[18, 0.02, 0.08]} /><meshBasicMaterial color={palette.paper} /></mesh>)}
    <mesh position={[0, 0.015, 0]} rotation-x={-Math.PI / 2}><circleGeometry args={[0.14, 16]} /><meshBasicMaterial color={palette.paper} /></mesh>
    <group position={[0, 0, -10]}>
      {[-3, 3].map((x) => <mesh key={x} position={[x, 1.2, 0]}><cylinderGeometry args={[0.07, 0.07, 2.4, 8]} /><meshStandardMaterial color={palette.paper} /></mesh>)}
      <mesh position={[0, 2.4, 0]}><boxGeometry args={[6.15, 0.14, 0.14]} /><meshStandardMaterial color={palette.paper} /></mesh>
      {Array.from({ length: 13 }, (_, index) => <mesh key={`net-${index}`} position={[-3 + index * 0.5, 1.2, -1]}><boxGeometry args={[0.015, 2.4, 0.015]} /><meshBasicMaterial color={palette.paper} /></mesh>)}
      {Array.from({ length: 6 }, (_, index) => <mesh key={`cross-${index}`} position={[0, index * 0.48, -1]}><boxGeometry args={[6, 0.015, 0.015]} /><meshBasicMaterial color={palette.paper} /></mesh>)}
    </group>
    <group ref={keeper} position={[0, 0, -9.5]}><CityPedestrian color={palette.orange} /></group>
    <group ref={ball} position={[0, 0.22, 0]}>
      <mesh castShadow><sphereGeometry args={[0.22, 16, 12]} /><meshStandardMaterial color={palette.paper} roughness={0.7} /></mesh>
      {[0, 1, 2, 3, 4, 5].map((index) => <group key={index} rotation-y={index * Math.PI / 3}><mesh position={[0, 0, 0.205]} rotation-x={Math.PI / 2}><cylinderGeometry args={[0.08, 0.08, 0.035, 5]} /><meshStandardMaterial color={palette.ink} /></mesh></group>)}
    </group>
    <group position={[0, 0, -11]}><SceneLabel text="ফুটবল মাঠ" background={palette.green} foreground={palette.paper} y={3.3} /></group>
    {game.mode === "football3v3" && <>
      <group ref={matchBall} position={[0, 0.22, 0]}><mesh castShadow><sphereGeometry args={[0.22, 16, 12]} /><meshStandardMaterial color="#f7f2e7" /></mesh></group>
      <group ref={matchPlayer}><CityPedestrian color="#f3cf67" walking={false} /></group>
      {game.footballMatch.teammates.map((player, index) => <group key={player.id} ref={(node) => { matchTeammates.current[index] = node; }}><CityPedestrian color="#4a91bd" walking /></group>)}
      {game.footballMatch.opponents.map((player, index) => <group key={player.id} ref={(node) => { matchOpponents.current[index] = node; }}><CityPedestrian color="#c75d50" walking /></group>)}
      <group position={[game.footballMatch.goalkeeper.position.x, 0, game.footballMatch.goalkeeper.position.z]}><CityPedestrian color="#8c62a8" /></group>
    </>}
  </group>;
}
