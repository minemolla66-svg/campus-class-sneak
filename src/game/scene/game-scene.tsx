import { ClassroomExtras } from "./classroom-extras";
import { Canvas, useFrame } from "@react-three/fiber";
import { Environment, Lightformer, PerspectiveCamera, Sky, useGLTF } from "@react-three/drei";
import { Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { BoxGeometry, MeshStandardMaterial, Object3D, Vector3 } from "three";
import type { BufferGeometry, DirectionalLight, Group, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, PerspectiveCamera as PerspectiveCameraType } from "three";
import type { ReactElement, RefObject } from "react";

import houseAsset from "@/assets/models/neighborhood-house.glb.asset.json";
import type { BunkGame } from "../sim/game";
import { keyboardInput } from "../sim/input";
import type { GameInput } from "../sim/input";
import { dist, inRect, rectCenter } from "../sim/geometry";
import { alertLevel } from "../sim/suspicion";
import { updateGameAudio } from "../sim/audio";
import type { Barrier, GuardDef, Prop } from "../sim/types";
import { AnimatedPerson, FIELDER_MODELS, FRIEND_MODELS, GUARD_MODELS } from "./person";
import { SceneLabel } from "./label";
import { Forest } from "./tree";
import { surfaceTexture } from "./textures";
import type { ScenePalette } from "./palette";
import { CityEnvironment, CityPedestrian } from "./city-environment";
import { adjustQuality, initialQuality, RENDER_QUALITY } from "./quality";
import type { QualityTier } from "./quality";
import { FootballField } from "./football-field";
import { FOOTBALL_SPOT } from "../sim/football";

interface SceneProps {
  game: BunkGame;
  keys: RefObject<Set<string>>;
  touch: RefObject<GameInput>;
  palette: ScenePalette;
  wrapper: RefObject<HTMLDivElement | null>;
}

interface WorldProps extends SceneProps {
  quality: QualityTier;
  onQualityChange: (quality: QualityTier) => void;
  fieldOfView: number;
}

type ConeMesh = Mesh<BufferGeometry, MeshBasicMaterial>;

const TREE_LAYOUT: Array<{ x: number; z: number; seed: number; height: number }> = [
  { x: 2, z: 9.2, seed: 3, height: 3.6 },
  { x: 8, z: 9.4, seed: 20, height: 4.3 },
  { x: 1, z: 14, seed: 37, height: 5 },
  { x: 23, z: 15.2, seed: 54, height: 3.6 },
  { x: -2, z: -1, seed: 71, height: 4.3 },
  { x: 25, z: -1, seed: 88, height: 5 },
  { x: -6, z: 18, seed: 105, height: 3.6 },
  { x: 30, z: 18, seed: 122, height: 4.3 },
  { x: -7, z: 2, seed: 139, height: 5 },
  { x: 31, z: 3, seed: 156, height: 3.6 },
  { x: 14, z: 22, seed: 173, height: 4.3 },
  { x: 4, z: 21, seed: 190, height: 5 },
];

const FIELDER_POSITIONS: ReadonlyArray<[number, number]> = [[12, 15.6], [18, 14.5], [5, 14.5]];

/** Third-person chase camera feel. */
const CAMERA_DISTANCE = 6.2;
const CAMERA_HEIGHT = 3.6;
const ZOOM_MIN = 0.4;
const ZOOM_MAX = 2.2;
function clampZoom(value: number): number { return Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, value)); }
const CAMERA_LOOK_HEIGHT = 1.1;
const CAMERA_FOLLOW = 10;
const CAMERA_TURN_SMOOTH = 8;
const CAMERA_AUTO_ALIGN = 0.9;
const CAMERA_ALIGN_MIN_FORWARD = 0.35;
const DRAG_TURN = 0.006;
const TOUCH_DRAG_TURN = 0.009;
const DRAG_HOLD_SECONDS = 1.5;

function wrapAngle(angle: number): number {
  return Math.atan2(Math.sin(angle), Math.cos(angle));
}

export function GameScene(props: SceneProps): ReactElement {
  const [quality, setQuality] = useState(initialQuality);
  const settings = RENDER_QUALITY[quality];
  const fieldOfView = props.game.level.num === 6 ? 66 : 55;
  return (
    <Canvas shadows={settings.shadows} dpr={settings.dpr} camera={{ position: [10, 3, 6], fov: fieldOfView, near: 0.1, far: 500 }} gl={{ antialias: false, alpha: false, powerPreference: "high-performance" }}>
      <World {...props} quality={quality} onQualityChange={setQuality} fieldOfView={fieldOfView} />
    </Canvas>
  );
}

function World({ game, keys, touch, palette, wrapper, quality, onQualityChange, fieldOfView }: WorldProps): ReactElement {
  const actors = useRef(new Map<string, Group>());
  const cones = useRef(new Map<string, ConeMesh>());
  const barrierRefs = useRef(new Map<string, Group>());
  const bikeRef = useRef<Group>(null);
  const cameraRef = useRef<PerspectiveCameraType>(null);
  const targetRef = useRef<Mesh>(null);
  const ballRef = useRef<Mesh>(null);
  const ready = useRef(false);
  const loaded = useRef(false);
  const aim = useRef(new Vector3(12, 0, 7));
  const cameraTarget = useRef(new Vector3());
  const eye = useRef(new Vector3(10, 3, 6));
  const eyeTarget = useRef(new Vector3());
  const sun = useRef<DirectionalLight>(null);
  const lastDrag = useRef(-10);
  const viewYaw = useRef(game.cameraYaw);
  const qualityWindow = useRef({ elapsed: 0, averageFrame: 1 / 60, frames: 0 });
  const qualitySettings = RENDER_QUALITY[quality];
  const grass = useMemo(() => surfaceTexture(palette.grass, palette.grassLight, "grass"), [palette]);
  const floor = useMemo(() => surfaceTexture(palette.floor, palette.floorLine, "floor"), [palette]);
  const wood = useMemo(() => surfaceTexture(palette.wood, palette.pitch, "wood"), [palette]);

  useEffect(() => () => {
    grass.dispose();
    floor.dispose();
    wood.dispose();
  }, [grass, floor, wood]);
  useEffect(() => {
    if (game.level.num === 6) {
      loaded.current = true;
    }
  }, [game.level.num]);

  useEffect(() => {
    const node = wrapper.current;
    let dragId: number | null = null;
    let lastX = 0;
    let lastY = 0;
    let turnRate = DRAG_TURN;
    const touches = new Map<number, { x: number; y: number }>();
    let pinchStart = 0;
    let zoomStart = 1;
    function spread(): number {
      const [a, b] = [...touches.values()];
      return a !== undefined && b !== undefined ? Math.hypot(a.x - b.x, a.y - b.y) : 0;
    }
    function wheel(event: WheelEvent): void {
      event.preventDefault();
      const dy = event.deltaY * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? 100 : 1);
      game.cameraZoom = clampZoom(game.cameraZoom * Math.exp(dy * 0.0015));
    }
    function down(event: PointerEvent): void {
      if (event.pointerType === "touch") {
        touches.set(event.pointerId, { x: event.clientX, y: event.clientY });
        if (touches.size === 2) {
          pinchStart = spread();
          zoomStart = game.cameraZoom;
          dragId = null;
          return;
        }
      }
      if (dragId === null) {
        dragId = event.pointerId;
        lastX = event.clientX;
        lastY = event.clientY;
        turnRate = event.pointerType === "touch" ? TOUCH_DRAG_TURN : DRAG_TURN;
      }
    }
    function move(event: PointerEvent): void {
      if (touches.has(event.pointerId)) {
        touches.set(event.pointerId, { x: event.clientX, y: event.clientY });
        if (touches.size === 2 && pinchStart > 0) {
          game.cameraZoom = clampZoom(zoomStart * pinchStart / Math.max(1, spread()));
          return;
        }
      }
      if (event.pointerId !== dragId) {
        return;
      }
      game.cameraYaw = wrapAngle(game.cameraYaw - (event.clientX - lastX) * turnRate);
      game.cameraPitch = Math.min(Math.PI / 3, Math.max(-Math.PI / 3, game.cameraPitch - (event.clientY - lastY) * turnRate));
      lastY = event.clientY;
      lastX = event.clientX;
      lastDrag.current = game.clock;
    }
    function up(event: PointerEvent): void {
      touches.delete(event.pointerId);
      if (touches.size < 2) {
        pinchStart = 0;
      }
      if (event.pointerId === dragId) {
        dragId = null;
      }
    }
    node?.addEventListener("pointerdown", down);
    node?.addEventListener("wheel", wheel, { passive: false });
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    return () => {
      node?.removeEventListener("pointerdown", down);
      node?.removeEventListener("wheel", wheel);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
    };
  }, [game, wrapper]);

  useFrame((state, frameDelta) => {
    const dt = Math.min(frameDelta, 0.05);
    if (frameDelta > 0 && frameDelta < 0.2) {
      qualityWindow.current.averageFrame += (frameDelta - qualityWindow.current.averageFrame) * 0.08;
      qualityWindow.current.elapsed += frameDelta;
      qualityWindow.current.frames += 1;
      if (qualityWindow.current.elapsed >= 6 && qualityWindow.current.frames >= 30) {
        const nextQuality = adjustQuality(quality, qualityWindow.current.averageFrame);
        if (nextQuality !== quality) {
          onQualityChange(nextQuality);
        }
        qualityWindow.current.elapsed = 0;
        qualityWindow.current.frames = 0;
      }
    }
    const keyboard = keyboardInput(keys.current);
    const input = { forward: Math.max(-1, Math.min(1, keyboard.forward + touch.current.forward)), right: Math.max(-1, Math.min(1, keyboard.right + touch.current.right)), run: keyboard.run || touch.current.run, brake: keyboard.brake === true || touch.current.brake === true };
    game.step(input, dt);
    const matchX = game.level.matchSpot.x;
    const matchZ = game.level.matchSpot.z;
    updateGameAudio({
      level: game.level.num,
      mode: game.mode,
      phase: game.phase,
      move: game.move,
      meter: Math.max(game.teacherPenalty, ...game.guards.map((guard) => guard.meter)),
      clock: game.clock,
      teacherWriting: !game.teacherWarning && !game.teacherWatching,
      teacherWarning: game.teacherWarning,
      guardsWalking: game.guards.some((guard) => guard.wait <= 0 && !guard.away),
      rain: game.flags.has("rain_started") || (game.level.rainFlag !== undefined && game.flags.has(game.level.rainFlag)),
    });
    for (const person of game.party) {
      const group = actors.current.get(person.id);
      if (group !== undefined) {
        const bob = game.mode === "play" && game.move !== "idle" ? Math.sin(game.clock * 14) * 0.055 : 0;
        const seated = person.id === game.active && game.seated && game.phase === "escape";
        const classmateSeated = person.id !== game.active
          && game.level.num === 1
          && game.phase === "escape"
          && game.move === "idle"
          && game.level.classRects.some((rect) => inRect(person.pos, rect));
        group.position.set(person.pos.x, seated || classmateSeated ? -0.55 : person.id === game.active && game.crouching ? -0.25 : bob, person.pos.z);
        group.rotation.y = person.yaw;
        group.visible = person.id !== game.active || game.cameraMode !== "first_person";
      }
    }
    if (bikeRef.current !== null) {
      bikeRef.current.visible = game.vehicle === "bike";
      bikeRef.current.position.set(game.player().pos.x, 0, game.player().pos.z);
      bikeRef.current.rotation.y = game.player().yaw;
    }
    for (const guard of game.guards) {
      const group = actors.current.get(guard.def.id);
      if (group !== undefined) {
        group.position.set(guard.pos.x, 0, guard.pos.z);
        group.rotation.y = guard.yaw;
        group.visible = !guard.away
          && (guard.def.activeFlag === undefined || game.flags.has(guard.def.activeFlag))
          && (guard.def.phase === undefined || guard.def.phase === "both" || guard.def.phase === game.phase);
      }
      const cone = cones.current.get(guard.def.id);
      if (cone !== undefined) {
        cone.material.color.set(palette[alertLevel(guard.meter)]);
      }
    }
    for (const barrier of game.level.barriers) {
      const group = barrierRefs.current.get(barrier.id);
      if (barrier.look === "door") {
        if (group !== undefined) {
          const target = barrier.openFlag !== undefined && game.flags.has(barrier.openFlag) ? -Math.PI / 2 : 0;
          group.rotation.y += (target - group.rotation.y) * (1 - Math.exp(-7 * dt));
        }
        continue;
      }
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
        ballRef.current.position.set(matchX + shotProgress * 7, 0.3 + Math.sin(shotProgress * Math.PI) * 3, matchZ - 1 + shotProgress * 2);
      } else {
        ballRef.current.position.set(matchX, 0.3, matchZ + 0.9 - game.cricket.marker * 1.9);
      }
    }
    const follow = ready.current ? 1 - Math.exp(-CAMERA_FOLLOW * dt) : 1;
    if (game.mode === "football") {
      eye.current.set(FOOTBALL_SPOT.x, 2.8, FOOTBALL_SPOT.z + 5.5);
      aim.current.set(FOOTBALL_SPOT.x, 1, FOOTBALL_SPOT.z - 8);
    } else if (matchMode) {
      cameraTarget.current.set(matchX, 0.5, matchZ + 0.8);
      eyeTarget.current.set(matchX, 2.6, matchZ - 3.6);
      aim.current.lerp(cameraTarget.current, follow);
      eye.current.lerp(eyeTarget.current, follow);
    } else {
      const walkingForward = input.forward > CAMERA_ALIGN_MIN_FORWARD && Math.abs(input.right) < input.forward;
      if (game.cameraMode !== "first_person" && game.mode === "play" && game.move !== "idle" && walkingForward && game.clock - lastDrag.current > DRAG_HOLD_SECONDS) {
        const behind = wrapAngle(player.yaw + Math.PI - game.cameraYaw);
        game.cameraYaw = wrapAngle(game.cameraYaw + behind * (1 - Math.exp(-CAMERA_AUTO_ALIGN * dt)));
      }
      const turn = ready.current ? 1 - Math.exp(-CAMERA_TURN_SMOOTH * dt) : 1;
      viewYaw.current = wrapAngle(viewYaw.current + wrapAngle(game.cameraYaw - viewYaw.current) * turn);
      cameraTarget.current.set(player.pos.x, CAMERA_LOOK_HEIGHT, player.pos.z);
      aim.current.lerp(cameraTarget.current, follow);
      if (game.cameraMode === "bonnet") {
        const heading = player.yaw;
        eye.current.set(player.pos.x - Math.sin(heading) * 1.05, 1.35, player.pos.z - Math.cos(heading) * 1.05);
        aim.current.set(player.pos.x + Math.sin(heading) * 8, 1.1, player.pos.z + Math.cos(heading) * 8);
      } else if (game.cameraMode === "first_person") {
        const headBob = game.move !== "idle" && game.mode === "play"
          ? Math.sin(game.clock * (game.move === "run" ? 11 : 7)) * (game.move === "run" ? 0.06 : 0.035)
          : 0;
        const standingHeight = game.seated ? 1.15 : game.crouching ? 0.85 : 1.65;
        eye.current.set(player.pos.x, standingHeight + headBob, player.pos.z);
        const headingPitch = game.cameraPitch;
        aim.current.set(
          player.pos.x + Math.sin(viewYaw.current) * 8,
          eye.current.y + headingPitch * 8,
          player.pos.z + Math.cos(viewYaw.current) * 8,
        );
      } else {
        eye.current.set(aim.current.x + Math.sin(viewYaw.current) * CAMERA_DISTANCE * game.cameraZoom, 1.2 + (CAMERA_HEIGHT - 1.2) * game.cameraZoom, aim.current.z + Math.cos(viewYaw.current) * CAMERA_DISTANCE * game.cameraZoom);
      }
    }
    if (cameraRef.current !== null) {
      cameraRef.current.position.copy(eye.current);
      cameraRef.current.lookAt(aim.current);
      const targetFov = game.cameraMode === "first_person" ? 75 : fieldOfView;
      if (cameraRef.current.fov !== targetFov) {
        cameraRef.current.fov = targetFov;
        cameraRef.current.updateProjectionMatrix();
      }
    }
    if (sun.current !== null) {
      sun.current.position.set(aim.current.x - 9, 18, aim.current.z + 6);
      sun.current.target.position.set(aim.current.x, 0, aim.current.z);
      sun.current.target.updateMatrixWorld();
    }
    if (loaded.current && !ready.current && wrapper.current !== null) {
      wrapper.current.dataset["sceneReady"] = "1";
      ready.current = true;
    }
  });

  return (
    <>
      <PerspectiveCamera ref={cameraRef} makeDefault position={[10, 3, 6]} fov={fieldOfView} near={0.1} far={500} />
      <color attach="background" args={[palette.sky]} />
      <fog attach="fog" args={[palette.sky, 22, game.level.num === 6 ? qualitySettings.fogFar : 75]} />
      <Sky distance={400} sunPosition={[-40, 30, 20]} turbidity={6} rayleigh={1.4} mieCoefficient={0.006} mieDirectionalG={0.85} />
      <ambientLight intensity={0.35} />
      <hemisphereLight args={[palette.sky, palette.grass, 0.9]} />
      <directionalLight ref={sun} position={[-8, 18, 4]} intensity={2.6} color="#fff1d6" castShadow={qualitySettings.shadows} shadow-mapSize={[qualitySettings.shadowMapSize, qualitySettings.shadowMapSize]} shadow-camera-left={-14} shadow-camera-right={14} shadow-camera-top={14} shadow-camera-bottom={-14} shadow-camera-far={60} shadow-bias={-0.0004} shadow-normalBias={0.02} />
      <Environment resolution={qualitySettings.environmentResolution}>
        <Lightformer intensity={1.5} position={[0, 10, 0]} rotation-x={Math.PI / 2} scale={[30, 30, 1]} />
        <Lightformer intensity={1} color={palette.sky} position={[-15, 5, 0]} rotation-y={Math.PI / 2} scale={[15, 15, 1]} />
      </Environment>
      <mesh position={[game.level.width / 2, -0.36, game.level.height / 2]} rotation-x={-Math.PI / 2} receiveShadow>
        <planeGeometry args={[game.level.width + 40, game.level.height + 40]} />
        <meshStandardMaterial color={palette.grass} roughness={1} />
      </mesh>
      <mesh position={[game.level.width / 2, -0.35, game.level.height / 2]} receiveShadow>
        <boxGeometry args={[game.level.width + 10, 0.6, game.level.height + 10]} />
        <meshStandardMaterial color={palette.grass} map={grass} roughness={1} />
      </mesh>
      {game.level.zones.map((zone) => {
        const center = rectCenter(zone.rect);
        const isGrass = zone.kind === "grass" || zone.kind === "field";
        const isRoad = zone.kind === "alley" || zone.kind === "road";
        const zoneColor = zone.kind === "market" || zone.kind === "canteen"
          ? palette.grassLight
          : zone.kind === "gate" || zone.kind === "store"
            ? palette.wallTop
            : zone.kind === "building" || zone.kind === "office" || zone.kind === "lab"
              ? palette.floorLine
              : zone.kind === "mud"
                ? palette.wood
                : palette.paper;
        return (
          <mesh key={zone.label} position={[center.x, 0, center.z]} rotation-x={-Math.PI / 2} receiveShadow>
            <planeGeometry args={[zone.rect.x1 - zone.rect.x0, zone.rect.z1 - zone.rect.z0]} />
            <meshStandardMaterial color={isRoad ? palette.road : isGrass ? palette.grass : zoneColor} map={isGrass ? grass : floor} roughness={0.9} />
          </mesh>
        );
      })}
      {game.level.num <= 6 && <group position={game.level.num === 6 ? [0, 0, 0] : [-150, 0, -150]}>
        <CityEnvironment
          palette={palette}
          quality={quality}
          playerPosition={game.level.num === 6 ? game.player().pos : { x: game.player().pos.x + 150, z: game.player().pos.z + 150 }}
          gameClock={game.clock}
          bellAt={game.level.num === 6 || game.bellAt === null ? game.bellAt : { x: game.bellAt.x + 150, z: game.bellAt.z + 150 }}
          bellUntil={game.bellUntil}
        />
      </group>}
      {game.level.num === 6 && <FootballField game={game} palette={palette} />}
      {game.level.barriers.filter((barrier) => barrier.render !== false).map((barrier) => barrier.look === "door"
        ? <Door key={barrier.id} barrier={barrier} palette={palette} hingeRef={(node) => { if (node === null) { barrierRefs.current.delete(barrier.id); } else { barrierRefs.current.set(barrier.id, node); } }} />
        : <group key={barrier.id} ref={(node) => { if (node !== null) { barrierRefs.current.set(barrier.id, node); } }}><Wall barrier={barrier} palette={palette} /></group>)}
      {game.level.num === 1 && <>
        <ClassroomStructure palette={palette} />
        <ClassroomExtras game={game} />
        <mesh position={[12, 0.8, 0.08]}>
          <boxGeometry args={[5.5, 1.5, 0.15]} />
          <meshStandardMaterial color={palette.chalk} />
        </mesh>
        <group position={[12, 0, 0]}><SceneLabel text="অষ্টম শ্রেণি · অঙ্ক" background={palette.chalk} foreground={palette.paper} y={1.1} /></group>
        <mesh position={[12, 0.4, 1]} castShadow><boxGeometry args={[2, 0.7, 0.6]} /><meshStandardMaterial map={wood} /></mesh>
      </>}
      {game.level.hides.map((spot) => {
        const center = rectCenter(spot.rect);
        return <group key={spot.id} position={[center.x, 0, center.z]}>
          {spot.kind === "shadow" ? <mesh rotation-x={-Math.PI / 2} position-y={0.015}><planeGeometry args={[spot.rect.x1 - spot.rect.x0, spot.rect.z1 - spot.rect.z0]} /><meshStandardMaterial color={palette.ink} transparent opacity={0.25} /></mesh> : spot.kind === "pillar" ? null : <>
            <mesh position={[-0.35, 0.25, 0]} castShadow><sphereGeometry args={[0.55, 8, 6]} /><meshStandardMaterial color={palette.grass} flatShading /></mesh>
            <mesh position={[0.25, 0.35, 0.12]} castShadow><sphereGeometry args={[0.65, 8, 6]} /><meshStandardMaterial color={palette.grassLight} flatShading /></mesh>
          </>}
        </group>;
      })}
      <mesh position={[game.level.matchSpot.x, 0.025, game.level.matchSpot.z - 0.1]} rotation-x={-Math.PI / 2} receiveShadow><planeGeometry args={[3, 2.6]} /><meshStandardMaterial color={palette.pitch} map={floor} /></mesh>
      <mesh ref={ballRef} position={[game.level.matchSpot.x, 0.3, game.level.matchSpot.z + 0.9]} castShadow><sphereGeometry args={[0.09, 12, 8]} /><meshStandardMaterial color={palette.red} /></mesh>
      {[game.level.matchSpot.z - 1, game.level.matchSpot.z + 0.9].map((z) => <group key={z} position={[game.level.matchSpot.x, 0, z]}>
        {[-0.14, 0, 0.14].map((x) => <mesh key={x} position={[x, 0.3, 0]} castShadow><cylinderGeometry args={[0.025, 0.025, 0.6, 5]} /><meshStandardMaterial color={palette.wood} /></mesh>)}
        <mesh position={[0, 0.6, 0]}><boxGeometry args={[0.35, 0.035, 0.035]} /><meshStandardMaterial color={palette.wood} /></mesh>
      </group>)}
      <mesh ref={targetRef} position={[6.5, 0.05, 1.2]} rotation-x={-Math.PI / 2}><ringGeometry args={[0.35, 0.5, 32]} /><meshBasicMaterial color={palette.yellow} /></mesh>
      <group ref={bikeRef} visible={false}>
        <BicycleModel palette={palette} />
      </group>
      <NeighborhoodProps props={(game.level.props ?? []).filter((prop) => prop.kind !== "bike" || !game.flags.has("bike_mounted"))} palette={palette} />
      <Forest trees={game.level.num === 1
        ? TREE_LAYOUT
        : (game.level.props ?? []).filter((prop) => prop.kind === "tree").map((prop, index) => ({ x: prop.at.x, z: prop.at.z, seed: index * 37 + 3, height: 3.2 + (index % 3) * 0.6 }))} palette={palette} />
      <Suspense fallback={null}>
        {game.level.num !== 6 && <Loaded onLoad={() => { loaded.current = true; }} />}
        {game.level.num !== 6 && FIELDER_POSITIONS.map(([x, z], index) => {
          const model = FIELDER_MODELS[index];
          if (model === undefined) {
            return null;
          }
          return <group key={`fielder-${index}`} position={[x + game.level.matchSpot.x - 11, 0, z + game.level.matchSpot.z - 14.2]} rotation-y={Math.PI}><AnimatedPerson url={model} height={1.45} getPose={() => "idle"} /></group>;
        })}
        {game.party.map((person) => <group key={person.id} ref={(node) => { if (node !== null) { actors.current.set(person.id, node); } }} position={[person.pos.x, 0, person.pos.z]}>
          {game.level.num === 6
            ? <CityPedestrian color="#328c86" />
            : <AnimatedPerson url={FRIEND_MODELS[person.id]} height={1.45} getPose={() => {
              if (game.mode !== "play") {
                return "idle";
              }
              if (person.id === game.active) {
                return game.move === "run" ? "run" : game.move === "walk" || game.move === "crouch" ? "walk" : "idle";
              }
              return dist(person.pos, game.player().pos) > 1.2 ? "walk" : "idle";
            }} />}
          <SceneLabel text={person.id === "rafi" ? "রাফি" : person.id === "fatik" ? "ফটিক" : person.id === "tunu" ? "টুনু" : person.id === "motu" ? "বাবু" : "নীরা"} background={person.id === "rafi" ? palette.teal : palette.paper} foreground={person.id === "rafi" ? palette.paper : palette.ink} />
        </group>)}
        {game.guards.map((guard) => <group key={guard.def.id} ref={(node) => { if (node !== null) { actors.current.set(guard.def.id, node); } }}>
          {guard.def.kind === "cctv" ? <SecurityCamera palette={palette} /> : <AnimatedPerson url={GUARD_MODELS[guard.def.kind]} height={guard.def.boss === true || guard.def.kind === "sir" ? 1.7 : 1.6} getPose={() => alertLevel(guard.meter) === "red" ? "run" : guard.wait > 0 ? "idle" : "walk"} />}
          {game.level.num === 2 && guard.def.id === "aya" && <mesh position={[0.35, 0.6, 0.15]} rotation-z={-0.5} castShadow><cylinderGeometry args={[0.035, 0.045, 1.1, 6]} /><meshStandardMaterial color={palette.wood} /></mesh>}
          <SceneLabel text={guard.def.name} background={palette.paper} foreground={palette.ink} y={1.8} />
          <SightCone guard={guard.def} palette={palette} coneRef={(node) => { if (node !== null) { cones.current.set(guard.def.id, node); } }} />
        </group>)}
      </Suspense>
    </>
  );
}

function NeighborhoodProps({ props, palette }: { props: Array<Prop>; palette: ScenePalette }): ReactElement {
  return <>{props.map((prop, index) => <EnvironmentProp key={`${prop.kind}-${index}`} prop={prop} palette={palette} />)}</>;
}

function EnvironmentProp({ prop, palette }: { prop: Prop; palette: ScenePalette }): ReactElement | null {
  if (prop.kind === "tree" || prop.kind === "board" || prop.kind === "desk") {
    return null;
  }
  return <group position={[prop.at.x, 0, prop.at.z]} rotation-y={prop.rot ?? 0} scale={prop.scale ?? 1}>
    {prop.kind === "house" && <>
      <mesh position={[0, 0.9, 0]} castShadow receiveShadow><boxGeometry args={[2.8, 1.8, 2.4]} /><meshStandardMaterial color={palette.wallTop} /></mesh>
      <mesh position={[0, 2, 0]} rotation-y={Math.PI / 4} castShadow><coneGeometry args={[2.1, 1.1, 4]} /><meshStandardMaterial color={palette.red} /></mesh>
      <mesh position={[0, 0.55, 1.22]} castShadow><boxGeometry args={[0.5, 1.1, 0.08]} /><meshStandardMaterial color={palette.wood} /></mesh>
    </>}
    {prop.kind === "stall" && <>
      <mesh position={[0, 1, 0]} castShadow><boxGeometry args={[2, 1.6, 1.3]} /><meshStandardMaterial color={palette.wood} /></mesh>
      <mesh position={[0, 1.9, 0]} castShadow><boxGeometry args={[2.5, 0.16, 1.8]} /><meshStandardMaterial color={palette.red} /></mesh>
    </>}
    {prop.kind === "counter" && <>
      <mesh position={[0, 0.55, 0]} castShadow><boxGeometry args={[1.5, 1.1, 0.7]} /><meshStandardMaterial color={palette.wood} /></mesh>
      <mesh position={[0, 1.12, 0]} castShadow><boxGeometry args={[1.65, 0.08, 0.82]} /><meshStandardMaterial color={palette.wallTop} /></mesh>
    </>}
    {prop.kind === "van" && <>
      <mesh position={[0, 0.65, 0]} castShadow><boxGeometry args={[1.6, 1.1, 3.2]} /><meshStandardMaterial color={palette.teal} /></mesh>
      <mesh position={[0, 1.18, 0.75]}><boxGeometry args={[1.25, 0.45, 0.08]} /><meshStandardMaterial color={palette.sky} transparent opacity={0.75} /></mesh>
      {[-1, 1].map((x) => <mesh key={x} position={[x * 0.7, 0.3, 0.9]} rotation-z={Math.PI / 2} castShadow><cylinderGeometry args={[0.28, 0.28, 0.12, 12]} /><meshStandardMaterial color={palette.ink} /></mesh>)}
      {[-1, 1].map((x) => <mesh key={x} position={[x * 0.7, 0.3, -1]} rotation-z={Math.PI / 2} castShadow><cylinderGeometry args={[0.28, 0.28, 0.12, 12]} /><meshStandardMaterial color={palette.ink} /></mesh>)}
    </>}
    {prop.kind === "rickshaw" && <>
      <mesh position={[0, 0.8, 0]} castShadow><boxGeometry args={[1.2, 0.85, 1.7]} /><meshStandardMaterial color={palette.red} /></mesh>
      <mesh position={[0, 1.3, 0.1]}><boxGeometry args={[1.15, 0.45, 0.08]} /><meshStandardMaterial color={palette.yellow} transparent opacity={0.7} /></mesh>
      {[-0.7, 0.7].map((x) => <mesh key={x} position={[x, 0.35, -0.5]} rotation-z={Math.PI / 2} castShadow><cylinderGeometry args={[0.32, 0.32, 0.12, 12]} /><meshStandardMaterial color={palette.ink} /></mesh>)}
      <mesh position={[0, 0.45, 1]} rotation-x={Math.PI / 2} castShadow><torusGeometry args={[0.28, 0.04, 6, 12]} /><meshStandardMaterial color={palette.ink} /></mesh>
    </>}
    {prop.kind === "ladder" && <>
      {[-0.4, 0.4].map((x) => <mesh key={x} position={[x, 1, 0]} rotation-x={-0.18} castShadow><boxGeometry args={[0.08, 2, 0.12]} /><meshStandardMaterial color={palette.wood} /></mesh>)}
      {Array.from({ length: 6 }, (_, index) => <mesh key={index} position={[0, 0.25 + index * 0.3, 0]} castShadow><boxGeometry args={[0.9, 0.06, 0.14]} /><meshStandardMaterial color={palette.wood} /></mesh>)}
    </>}
    {prop.kind === "bricks" && Array.from({ length: 5 }, (_, index) => <mesh key={index} position={[(index % 2) * 0.45, 0.18 + Math.floor(index / 2) * 0.36, 0]} castShadow><boxGeometry args={[0.75, 0.32, 0.45]} /><meshStandardMaterial color={palette.red} /></mesh>)}
    {prop.kind === "bike" && <BicycleModel palette={palette} />}
    {prop.kind === "pillar" && <mesh position-y={1.35} castShadow receiveShadow><cylinderGeometry args={[0.28, 0.32, 2.7, 8]} /><meshStandardMaterial color={palette.wallTop} roughness={0.78} /></mesh>}
    {prop.kind === "notice-board" && <>
      <mesh position={[0, 1.35, 0]} castShadow><boxGeometry args={[2.1, 1.2, 0.14]} /><meshStandardMaterial color={palette.wood} /></mesh>
      <mesh position={[0, 1.35, 0.09]}><boxGeometry args={[1.82, 0.92, 0.04]} /><meshStandardMaterial color={palette.paper} /></mesh>
    </>}
    {prop.kind === "lab-table" && <>
      <mesh position-y={1.05} castShadow><boxGeometry args={[2.1, 0.14, 1.15]} /><meshStandardMaterial color={palette.wood} /></mesh>
      {[-0.86, 0.86].flatMap((x) => [-0.42, 0.42].map((z) => <mesh key={`${x}-${z}`} position={[x, 0.5, z]} castShadow><boxGeometry args={[0.12, 1, 0.12]} /><meshStandardMaterial color={palette.ink} /></mesh>))}
    </>}
    {prop.kind === "glass-cabinet" && <>
      <mesh position-y={1.1} castShadow><boxGeometry args={[1.25, 2.2, 0.72]} /><meshStandardMaterial color={palette.sky} transparent opacity={0.22} depthWrite={false} /></mesh>
      <mesh position={[0, 2.22, 0]}><boxGeometry args={[1.36, 0.12, 0.82]} /><meshStandardMaterial color={palette.wood} /></mesh>
      {[-0.6, 0.6].flatMap((x) => [-0.34, 0.34].map((z) => <mesh key={`${x}-${z}`} position={[x, 1.1, z]}><boxGeometry args={[0.07, 2.2, 0.07]} /><meshStandardMaterial color={palette.wood} /></mesh>))}
    </>}
    {prop.kind === "skeleton" && <>
      <mesh position-y={1.35}><sphereGeometry args={[0.24, 8, 8]} /><meshStandardMaterial color="#e8e1cf" /></mesh>
      <mesh position-y={0.82}><cylinderGeometry args={[0.08, 0.12, 0.85, 6]} /><meshStandardMaterial color="#e8e1cf" /></mesh>
      {[-0.38, 0.38].map((x) => <mesh key={x} position={[x, 0.9, 0]} rotation-z={x > 0 ? -0.5 : 0.5}><cylinderGeometry args={[0.045, 0.045, 0.82, 6]} /><meshStandardMaterial color="#e8e1cf" /></mesh>)}
      {[-0.18, 0.18].map((x) => <mesh key={x} position={[x, 0.25, 0]} rotation-z={x > 0 ? -0.2 : 0.2}><cylinderGeometry args={[0.05, 0.05, 0.65, 6]} /><meshStandardMaterial color="#e8e1cf" /></mesh>)}
    </>}
    {prop.kind === "beaker" && <>
      <mesh position-y={0.27}><cylinderGeometry args={[0.22, 0.16, 0.5, 8, 1, true]} /><meshStandardMaterial color={palette.sky} transparent opacity={0.5} side={2} /></mesh>
      <mesh position-y={0.18}><cylinderGeometry args={[0.15, 0.15, 0.18, 8]} /><meshStandardMaterial color={palette.green} transparent opacity={0.8} /></mesh>
    </>}
    {prop.kind === "bike-shed" && <>
      <mesh position-y={2.2} castShadow><boxGeometry args={[5, 0.18, 3.2]} /><meshStandardMaterial color={palette.wallTop} roughness={0.7} /></mesh>
      {[-2.35, 2.35].flatMap((x) => [-1.4, 1.4].map((z) => <mesh key={`${x}-${z}`} position={[x, 1.1, z]} castShadow><boxGeometry args={[0.1, 2.2, 0.1]} /><meshStandardMaterial color={palette.ink} /></mesh>))}
    </>}
    {prop.kind === "bookshelf" && <>
      <mesh position-y={1.1} castShadow><boxGeometry args={[2, 2.2, 0.45]} /><meshStandardMaterial color={palette.wood} /></mesh>
      {[0.45, 0.95, 1.45, 1.95].map((y) => <mesh key={y} position={[0, y, 0.25]}><boxGeometry args={[1.8, 0.07, 0.05]} /><meshStandardMaterial color={palette.wallTop} /></mesh>)}
      {Array.from({ length: 10 }, (_, index) => <mesh key={index} position={[-0.78 + (index % 5) * 0.39, 0.68 + Math.floor(index / 5) * 0.95, 0.14]}><boxGeometry args={[0.26, 0.42, 0.18]} /><meshStandardMaterial color={index % 2 === 0 ? palette.red : palette.teal} /></mesh>)}
    </>}
  </group>;
}

function BicycleModel({ palette }: { palette: ScenePalette }): ReactElement {
  return <group>
    {[-0.55, 0.55].map((z) => <mesh key={z} position={[0, 0.38, z]} rotation-y={Math.PI / 2} castShadow>
      <torusGeometry args={[0.34, 0.035, 6, 18]} />
      <meshStandardMaterial color={palette.ink} />
    </mesh>)}
    <mesh position={[0, 0.72, 0]} rotation-x={Math.PI / 2} castShadow><cylinderGeometry args={[0.035, 0.035, 1.15, 6]} /><meshStandardMaterial color={palette.red} /></mesh>
    <mesh position={[0, 0.75, -0.5]} rotation-x={Math.PI / 2} castShadow><cylinderGeometry args={[0.025, 0.025, 0.75, 6]} /><meshStandardMaterial color={palette.red} /></mesh>
    <mesh position={[0, 0.8, 0.5]} rotation-x={Math.PI / 2} castShadow><cylinderGeometry args={[0.025, 0.025, 0.75, 6]} /><meshStandardMaterial color={palette.red} /></mesh>
    <mesh position={[0, 1, 0.55]} castShadow><boxGeometry args={[0.8, 0.06, 0.08]} /><meshStandardMaterial color={palette.wood} /></mesh>
    <mesh position={[0, 0.78, -0.45]} castShadow><boxGeometry args={[0.42, 0.08, 0.25]} /><meshStandardMaterial color={palette.wood} /></mesh>
  </group>;
}

function SecurityCamera({ palette }: { palette: ScenePalette }): ReactElement {
  return <group position={[0, 1.8, 0]}>
    <mesh castShadow><boxGeometry args={[0.34, 0.24, 0.48]} /><meshStandardMaterial color={palette.ink} /></mesh>
    <mesh position={[0, -0.02, 0.27]}><sphereGeometry args={[0.1, 8, 8]} /><meshStandardMaterial color={palette.red} emissive={palette.red} emissiveIntensity={0.35} /></mesh>
    <mesh position={[0, 0.3, -0.28]} rotation-x={Math.PI / 2}><cylinderGeometry args={[0.035, 0.035, 0.5, 6]} /><meshStandardMaterial color={palette.ink} /></mesh>
  </group>;
}

function Loaded({ onLoad }: { onLoad: () => void }): null {
  useGLTF(houseAsset.url);
  useEffect(onLoad, [onLoad]);
  return null;
}

function Wall({ barrier, palette }: { barrier: Barrier; palette: ScenePalette }): ReactElement {
  const center = rectCenter(barrier.rect);
  const bench = barrier.look === "bench";
  const height = bench ? 0.4 : barrier.look === "low" || barrier.look === "fence" ? 0.65 : barrier.look === "high" ? 2.2 : 1.05;
  return <group position={[center.x, 0, center.z]}>
    <mesh position-y={height / 2} castShadow receiveShadow><boxGeometry args={[barrier.rect.x1 - barrier.rect.x0, height, barrier.rect.z1 - barrier.rect.z0]} /><meshStandardMaterial color={bench ? palette.wood : palette.wall} roughness={0.85} /></mesh>
    {!bench && <mesh position-y={height + 0.04}><boxGeometry args={[barrier.rect.x1 - barrier.rect.x0 + 0.04, 0.1, barrier.rect.z1 - barrier.rect.z0 + 0.04]} /><meshStandardMaterial color={palette.wallTop} /></mesh>}
  </group>;
}

interface ClassroomBox {
  position: [number, number, number];
  size: [number, number, number];
}

function boxMatrix(box: ClassroomBox): Matrix4 {
  const object = new Object3D();
  object.position.set(...box.position);
  object.scale.set(...box.size);
  object.updateMatrix();
  return object.matrix.clone();
}

function writeClassroomBoxes(mesh: InstancedMesh | null, boxes: Array<ClassroomBox>): void {
  if (mesh === null) {
    return;
  }
  boxes.forEach((box, index) => {
    mesh.setMatrixAt(index, boxMatrix(box));
  });
  mesh.instanceMatrix.needsUpdate = true;
  mesh.computeBoundingSphere();
}

function ClassroomStructure({ palette }: { palette: ScenePalette }): ReactElement {
  const walls = useRef<InstancedMesh>(null);
  const frames = useRef<InstancedMesh>(null);
  const panes = useRef<InstancedMesh>(null);
  const geometry = useMemo(() => new BoxGeometry(1, 1, 1), []);
  const wallMaterial = useMemo(() => new MeshStandardMaterial({ color: palette.wall, roughness: 0.9 }), [palette.wall]);
  const frameMaterial = useMemo(() => new MeshStandardMaterial({ color: palette.wood, roughness: 0.75 }), [palette.wood]);
  const paneMaterial = useMemo(() => new MeshStandardMaterial({ color: palette.sky, roughness: 0.22, metalness: 0.08, transparent: true, opacity: 0.48, depthWrite: false }), [palette.sky]);
  const wallBoxes = useMemo(() => {
    const boxes: Array<ClassroomBox> = [];
    for (const x of [0.1, 23.9]) {
      boxes.push(
        { position: [x, 0.35, 2.25], size: [0.18, 0.7, 4.5] },
        { position: [x, 1.9, 2.25], size: [0.18, 0.6, 4.5] },
        { position: [x, 1.225, 0.3], size: [0.18, 0.85, 0.6] },
        { position: [x, 1.225, 2.25], size: [0.18, 0.85, 0.95] },
        { position: [x, 1.225, 4.2], size: [0.18, 0.85, 0.6] },
      );
    }
    return boxes;
  }, []);
  const frameBoxes = useMemo(() => {
    const boxes: Array<ClassroomBox> = [];
    for (const side of [{ x: 0.1, outward: -1 }, { x: 23.9, outward: 1 }]) {
      for (const z of [1.15, 3.35]) {
        boxes.push(
          { position: [side.x, 1.225, z - 0.52], size: [0.2, 0.85, 0.06] },
          { position: [side.x, 1.225, z + 0.52], size: [0.2, 0.85, 0.06] },
          { position: [side.x, 1.225, z], size: [0.2, 0.06, 1.04] },
        );
      }
    }
    return boxes;
  }, []);
  const paneBoxes = useMemo(() => {
    const boxes: Array<ClassroomBox> = [];
    for (const side of [{ x: 0.1, outward: -1 }, { x: 23.9, outward: 1 }]) {
      for (const z of [1.15, 3.35]) {
        boxes.push({ position: [side.x + side.outward * 0.11, 1.225, z], size: [0.035, 0.76, 0.94] });
      }
    }
    return boxes;
  }, []);

  useLayoutEffect(() => {
    writeClassroomBoxes(walls.current, wallBoxes);
    writeClassroomBoxes(frames.current, frameBoxes);
    writeClassroomBoxes(panes.current, paneBoxes);
  }, [wallBoxes, frameBoxes, paneBoxes]);
  useEffect(() => () => {
    geometry.dispose();
    wallMaterial.dispose();
    frameMaterial.dispose();
    paneMaterial.dispose();
  }, [geometry, wallMaterial, frameMaterial, paneMaterial]);

  return <group>
    <instancedMesh ref={walls} args={[geometry, wallMaterial, wallBoxes.length]} castShadow receiveShadow />
    <instancedMesh ref={frames} args={[geometry, frameMaterial, frameBoxes.length]} castShadow receiveShadow />
    <instancedMesh ref={panes} args={[geometry, paneMaterial, paneBoxes.length]} />
  </group>;
}

function Door({ barrier, palette, hingeRef }: { barrier: Barrier; palette: ScenePalette; hingeRef: (node: Group | null) => void }): ReactElement {
  const center = rectCenter(barrier.rect);
  const width = barrier.rect.x1 - barrier.rect.x0;
  return <group position={[barrier.rect.x0, 0, center.z]}>
    <mesh position={[0.06, 1.1, 0]} castShadow><boxGeometry args={[0.12, 2.2, 0.18]} /><meshStandardMaterial color={palette.wallTop} /></mesh>
    <mesh position={[width - 0.06, 1.1, 0]} castShadow><boxGeometry args={[0.12, 2.2, 0.18]} /><meshStandardMaterial color={palette.wallTop} /></mesh>
    <mesh position={[width / 2, 2.14, 0]} castShadow><boxGeometry args={[width, 0.12, 0.18]} /><meshStandardMaterial color={palette.wallTop} /></mesh>
    <group ref={hingeRef}>
      <mesh position={[width / 2, 1.05, 0]} castShadow receiveShadow><boxGeometry args={[width - 0.12, 2.1, 0.12]} /><meshStandardMaterial color={palette.wood} roughness={0.72} /></mesh>
      <mesh position={[width - 0.24, 1, 0.08]}><sphereGeometry args={[0.055, 8, 8]} /><meshStandardMaterial color={palette.yellow} metalness={0.3} roughness={0.35} /></mesh>
    </group>
  </group>;
}

function SightCone({ guard, palette, coneRef }: { guard: GuardDef; palette: ScenePalette; coneRef: (node: ConeMesh | null) => void }): ReactElement {
  const angle = guard.fov * Math.PI / 180;
  return <mesh ref={coneRef} position-y={0.018} rotation-x={-Math.PI / 2}>
    <circleGeometry args={[guard.view, 32, -Math.PI / 2 - angle / 2, angle]} />
    <meshBasicMaterial color={palette.yellow} transparent opacity={0.18} depthWrite={false} />
  </mesh>;
}