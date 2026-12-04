import { Canvas, useFrame } from "@react-three/fiber";
import { Environment, Lightformer, useGLTF } from "@react-three/drei";
import { Suspense, useEffect, useMemo, useRef } from "react";
import { Vector3 } from "three";
import type { BufferGeometry, Group, Mesh, MeshBasicMaterial } from "three";
import type { ReactElement, RefObject } from "react";

import characterAsset from "@/assets/models/school-character.glb.asset.json";
import houseAsset from "@/assets/models/neighborhood-house.glb.asset.json";
import treeAsset from "@/assets/models/school-trees.glb.asset.json";
import type { BunkGame } from "../sim/game";
import { keyboardInput } from "../sim/input";
import type { GameInput } from "../sim/input";
import { rectCenter } from "../sim/geometry";
import { alertLevel } from "../sim/suspicion";
import type { Barrier, GuardDef } from "../sim/types";
import { Model } from "./model";
import { SceneLabel } from "./label";
import { surfaceTexture } from "./textures";
import type { ScenePalette } from "./palette";

interface SceneProps {
  game: BunkGame;
  keys: RefObject<Set<string>>;
  touch: RefObject<GameInput>;
  palette: ScenePalette;
  wrapper: RefObject<HTMLDivElement | null>;
}

type ConeMesh = Mesh<BufferGeometry, MeshBasicMaterial>;

export function GameScene(props: SceneProps): ReactElement {
  return (
    <Canvas orthographic shadows dpr={[1, 1.5]} camera={{ position: [20, 23, 22], zoom: 40, near: 0.1, far: 140 }} gl={{ antialias: true, alpha: false }}>
      <World {...props} />
    </Canvas>
  );
}

function World({ game, keys, touch, palette, wrapper }: SceneProps): ReactElement {
  const actors = useRef(new Map<string, Group>());
  const cones = useRef(new Map<string, ConeMesh>());
  const barrierRefs = useRef(new Map<string, Group>());
  const targetRef = useRef<Mesh>(null);
  const ballRef = useRef<Mesh>(null);
  const ready = useRef(false);
  const loaded = useRef(false);
  const aim = useRef(new Vector3(12, 0, 7));
  const cameraTarget = useRef(new Vector3());
  const grass = useMemo(() => surfaceTexture(palette.grass, palette.grassLight, "grass"), [palette]);
  const floor = useMemo(() => surfaceTexture(palette.floor, palette.floorLine, "floor"), [palette]);
  const wood = useMemo(() => surfaceTexture(palette.wood, palette.pitch, "wood"), [palette]);

  useEffect(() => () => {
    grass.dispose();
    floor.dispose();
    wood.dispose();
  }, [grass, floor, wood]);

  useFrame((state, frameDelta) => {
    const dt = Math.min(frameDelta, 0.05);
    const keyboard = keyboardInput(keys.current);
    const input = { forward: Math.max(-1, Math.min(1, keyboard.forward + touch.current.forward)), right: Math.max(-1, Math.min(1, keyboard.right + touch.current.right)), run: keyboard.run || touch.current.run };
    game.step(input, dt);
    for (const person of game.party) {
      const group = actors.current.get(person.id);
      if (group !== undefined) {
        const bob = game.mode === "play" && game.move !== "idle" ? Math.sin(game.clock * 14) * 0.055 : 0;
        group.position.set(person.pos.x, person.id === game.active && game.crouching ? -0.25 : bob, person.pos.z);
        group.rotation.y = person.yaw;
      }
    }
    for (const guard of game.guards) {
      const group = actors.current.get(guard.def.id);
      if (group !== undefined) {
        group.position.set(guard.pos.x, 0, guard.pos.z);
        group.rotation.y = guard.yaw;
        group.visible = !guard.away && (guard.def.activeFlag === undefined || game.flags.has(guard.def.activeFlag));
      }
      const cone = cones.current.get(guard.def.id);
      if (cone !== undefined) {
        cone.material.color.set(palette[alertLevel(guard.meter)]);
      }
    }
    for (const barrier of game.level.barriers) {
      const group = barrierRefs.current.get(barrier.id);
      if (group !== undefined) {
        group.visible = barrier.openFlag === undefined || !game.flags.has(barrier.openFlag);
      }
    }
    const target = game.objective().target;
    if (targetRef.current !== null) {
      targetRef.current.visible = target !== null && game.mode !== "match";
      if (target !== null) {
        targetRef.current.position.set(target.x, 0.05, target.z);
      }
    }
    const player = game.player();
    const matchMode = game.mode === "match";
    if (ballRef.current !== null) {
      ballRef.current.visible = matchMode;
      const shotProgress = 1 - game.cricket.cooldown / 1.6;
      if (game.cricket.cooldown > 0) {
        ballRef.current.position.set(12 + shotProgress * 7, 0.3 + Math.sin(shotProgress * Math.PI) * 3, 13.2 + shotProgress * 2);
      } else {
        ballRef.current.position.set(12, 0.3, 15.1 - game.cricket.marker * 1.9);
      }
    }
    const viewX = matchMode ? 12 : Math.max(6, Math.min(19, player.pos.x + 2));
    const viewZ = matchMode ? 13 : Math.max(4, Math.min(12, player.pos.z + 3));
    aim.current.lerp(cameraTarget.current.set(viewX, 0, viewZ), 1 - Math.exp(-4 * dt));
    state.camera.position.set(aim.current.x + 8, 22, aim.current.z + 10);
    state.camera.lookAt(aim.current);
    if ("zoom" in state.camera) {
      const zoom = state.size.width < 700 ? Math.max(24, state.size.width / 15) : Math.min(52, state.size.width / 27);
      state.camera.zoom = zoom;
      state.camera.updateProjectionMatrix();
    }
    if (loaded.current && !ready.current && wrapper.current !== null) {
      wrapper.current.dataset["sceneReady"] = "1";
      ready.current = true;
    }
  });

  return (
    <>
      <color attach="background" args={[palette.sky]} />
      <ambientLight intensity={0.8} />
      <hemisphereLight args={[palette.paper, palette.grass, 1.1]} />
      <directionalLight position={[-8, 22, 4]} intensity={2.1} castShadow shadow-mapSize={[1024, 1024]} shadow-camera-left={-30} shadow-camera-right={30} shadow-camera-top={30} shadow-camera-bottom={-30} shadow-bias={-0.001} />
      <Environment resolution={64}>
        <Lightformer intensity={1.5} position={[0, 10, 0]} rotation-x={Math.PI / 2} scale={[30, 30, 1]} />
        <Lightformer intensity={1} color={palette.sky} position={[-15, 5, 0]} rotation-y={Math.PI / 2} scale={[15, 15, 1]} />
      </Environment>
      <mesh position={[12, -0.35, 8]} receiveShadow>
        <boxGeometry args={[35, 0.6, 26]} />
        <meshStandardMaterial color={palette.grass} map={grass} roughness={1} />
      </mesh>
      {game.level.zones.map((zone) => {
        const center = rectCenter(zone.rect);
        const isGrass = zone.kind === "grass" || zone.kind === "field" || zone.kind === "canteen";
        const isRoad = zone.kind === "alley" || zone.kind === "road";
        return (
          <mesh key={zone.label} position={[center.x, 0, center.z]} rotation-x={-Math.PI / 2} receiveShadow>
            <planeGeometry args={[zone.rect.x1 - zone.rect.x0, zone.rect.z1 - zone.rect.z0]} />
            <meshStandardMaterial color={isRoad ? palette.road : palette.paper} map={isGrass ? grass : floor} roughness={0.9} />
          </mesh>
        );
      })}
      {game.level.barriers.map((barrier) => <group key={barrier.id} ref={(node) => { if (node !== null) { barrierRefs.current.set(barrier.id, node); } }}><Wall barrier={barrier} palette={palette} /></group>)}
      <mesh position={[12, 0.8, 0.08]}>
        <boxGeometry args={[5.5, 1.5, 0.15]} />
        <meshStandardMaterial color={palette.chalk} />
      </mesh>
      <group position={[12, 0, 0]}><SceneLabel text="অষ্টম শ্রেণি · অঙ্ক" background={palette.chalk} foreground={palette.paper} y={1.1} /></group>
      <mesh position={[12, 0.4, 1]} castShadow><boxGeometry args={[2, 0.7, 0.6]} /><meshStandardMaterial map={wood} /></mesh>
      <mesh position={[0, 1, 2.2]} castShadow><boxGeometry args={[0.18, 2, 4.5]} /><meshStandardMaterial color={palette.wall} /></mesh>
      <mesh position={[24, 1, 2.2]} castShadow><boxGeometry args={[0.18, 2, 4.5]} /><meshStandardMaterial color={palette.wall} /></mesh>
      {game.level.hides.map((spot) => {
        const center = rectCenter(spot.rect);
        return <group key={spot.id} position={[center.x, 0, center.z]}>
          {spot.kind === "shadow" ? <mesh rotation-x={-Math.PI / 2} position-y={0.015}><planeGeometry args={[spot.rect.x1 - spot.rect.x0, spot.rect.z1 - spot.rect.z0]} /><meshStandardMaterial color={palette.ink} transparent opacity={0.25} /></mesh> : <>
            <mesh position={[-0.35, 0.25, 0]} castShadow><sphereGeometry args={[0.55, 8, 6]} /><meshStandardMaterial color={palette.grass} flatShading /></mesh>
            <mesh position={[0.25, 0.35, 0.12]} castShadow><sphereGeometry args={[0.65, 8, 6]} /><meshStandardMaterial color={palette.grassLight} flatShading /></mesh>
          </>}
        </group>;
      })}
      <mesh position={[12, 0.025, 14.1]} rotation-x={-Math.PI / 2} receiveShadow><planeGeometry args={[3, 2.6]} /><meshStandardMaterial color={palette.pitch} map={floor} /></mesh>
      <mesh ref={ballRef} position={[12, 0.3, 15]} castShadow><sphereGeometry args={[0.09, 12, 8]} /><meshStandardMaterial color={palette.red} /></mesh>
      {[13.2, 15.1].map((z) => <group key={z} position={[12, 0, z]}>
        {[-0.14, 0, 0.14].map((x) => <mesh key={x} position={[x, 0.3, 0]} castShadow><cylinderGeometry args={[0.025, 0.025, 0.6, 5]} /><meshStandardMaterial color={palette.wood} /></mesh>)}
        <mesh position={[0, 0.6, 0]}><boxGeometry args={[0.35, 0.035, 0.035]} /><meshStandardMaterial color={palette.wood} /></mesh>
      </group>)}
      <mesh ref={targetRef} position={[6.5, 0.05, 1.2]} rotation-x={-Math.PI / 2}><ringGeometry args={[0.35, 0.5, 32]} /><meshBasicMaterial color={palette.yellow} /></mesh>
      <Suspense fallback={null}>
        <Loaded onLoad={() => { loaded.current = true; }} />
        {[[12, 15.6], [18, 14.5], [5, 14.5]].map(([x, z], index) => <group key={`fielder-${index}`} position={[x ?? 0, 0, z ?? 0]} rotation-y={Math.PI}><Model url={characterAsset.url} height={0.95} /></group>)}
        {game.party.map((person) => <group key={person.id} ref={(node) => { if (node !== null) { actors.current.set(person.id, node); } }} position={[person.pos.x, 0, person.pos.z]}>
          <Model url={characterAsset.url} height={1.1} />
          <mesh position={[0, 0.65, -0.27]} castShadow><boxGeometry args={[0.35, 0.4, 0.17]} /><meshStandardMaterial color={palette.teal} /></mesh>
          <SceneLabel text={person.id === "rafi" ? "রাফি" : person.id === "fatik" ? "ফটিক" : person.id === "tunu" ? "টুনু" : person.id === "motu" ? "বাবু" : "নীরা"} background={person.id === "rafi" ? palette.teal : palette.paper} foreground={person.id === "rafi" ? palette.paper : palette.ink} />
        </group>)}
        {game.guards.map((guard) => <group key={guard.def.id} ref={(node) => { if (node !== null) { actors.current.set(guard.def.id, node); } }}>
          <Model url={characterAsset.url} height={1.3} />
          <mesh position={[0, 1.15, 0]} castShadow><cylinderGeometry args={[0.2, 0.25, 0.12, 8]} /><meshStandardMaterial color={palette.wood} /></mesh>
          <SceneLabel text={guard.def.name} background={palette.paper} foreground={palette.ink} y={1.8} />
          <SightCone guard={guard.def} palette={palette} coneRef={(node) => { if (node !== null) { cones.current.set(guard.def.id, node); } }} />
        </group>)}
        {[[-3, 6], [27, 6], [27, 12], [-3, 13]].map(([x, z], index) => <group key={index} position={[x ?? 0, 0, z ?? 0]} rotation-y={index % 2 === 0 ? 0 : Math.PI}><Model url={houseAsset.url} height={4} /></group>)}
        {[[2, 9.2], [8, 9.4], [1, 14], [23, 15.2], [-2, -1], [25, -1]].map(([x, z], index) => <group key={index} position={[x ?? 0, 0, z ?? 0]}><Model url={treeAsset.url} height={3.3} /></group>)}
      </Suspense>
    </>
  );
}

function Loaded({ onLoad }: { onLoad: () => void }): null {
  useGLTF(characterAsset.url);
  useGLTF(houseAsset.url);
  useGLTF(treeAsset.url);
  useEffect(onLoad, [onLoad]);
  return null;
}

function Wall({ barrier, palette }: { barrier: Barrier; palette: ScenePalette }): ReactElement {
  const center = rectCenter(barrier.rect);
  const bench = barrier.look === "bench";
  const height = bench ? 0.4 : barrier.look === "low" ? 0.65 : barrier.look === "fence" ? 0.65 : barrier.look === "high" ? 1.8 : 1.05;
  return <group position={[center.x, 0, center.z]}>
    <mesh position-y={height / 2} castShadow receiveShadow><boxGeometry args={[barrier.rect.x1 - barrier.rect.x0, height, barrier.rect.z1 - barrier.rect.z0]} /><meshStandardMaterial color={bench ? palette.wood : barrier.look === "door" ? palette.teal : palette.wall} roughness={0.85} /></mesh>
    {!bench && <mesh position-y={height + 0.04}><boxGeometry args={[barrier.rect.x1 - barrier.rect.x0 + 0.04, 0.1, barrier.rect.z1 - barrier.rect.z0 + 0.04]} /><meshStandardMaterial color={palette.wallTop} /></mesh>}
  </group>;
}

function SightCone({ guard, palette, coneRef }: { guard: GuardDef; palette: ScenePalette; coneRef: (node: ConeMesh | null) => void }): ReactElement {
  const angle = guard.fov * Math.PI / 180;
  return <mesh ref={coneRef} position-y={0.018} rotation-x={-Math.PI / 2}>
    <circleGeometry args={[guard.view, 32, -Math.PI / 2 - angle / 2, angle]} />
    <meshBasicMaterial color={palette.yellow} transparent opacity={0.18} depthWrite={false} />
  </mesh>;
}