import { ClassroomExtras } from "./classroom-extras";
import { Canvas, useFrame } from "@react-three/fiber";
import { Environment, Lightformer, Sky, useGLTF } from "@react-three/drei";
import { Suspense, useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { BoxGeometry, MeshStandardMaterial, Object3D, Vector3 } from "three";
import type { BufferGeometry, DirectionalLight, Group, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial } from "three";
import type { ReactElement, RefObject } from "react";

import houseAsset from "@/assets/models/neighborhood-house.glb.asset.json";
import type { BunkGame } from "../sim/game";
import { keyboardInput } from "../sim/input";
import type { GameInput } from "../sim/input";
import { dist, rectCenter } from "../sim/geometry";
import { alertLevel } from "../sim/suspicion";
import type { Barrier, GuardDef } from "../sim/types";
import { Model } from "./model";
import { AnimatedPerson, FIELDER_MODELS, FRIEND_MODELS, GUARD_MODELS } from "./person";
import { SceneLabel } from "./label";
import { Forest } from "./tree";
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
const ZOOM_MAX = 1.8;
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
  return (
    <Canvas shadows dpr={[1, 1.5]} camera={{ position: [10, 3, 6], fov: 55, near: 0.1, far: 500 }} gl={{ antialias: false, alpha: false, powerPreference: "high-performance" }}>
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
  const eye = useRef(new Vector3(10, 3, 6));
  const eyeTarget = useRef(new Vector3());
  const sun = useRef<DirectionalLight>(null);
  const lastDrag = useRef(-10);
  const viewYaw = useRef(game.cameraYaw);
  const grass = useMemo(() => surfaceTexture(palette.grass, palette.grassLight, "grass"), [palette]);
  const floor = useMemo(() => surfaceTexture(palette.floor, palette.floorLine, "floor"), [palette]);
  const wood = useMemo(() => surfaceTexture(palette.wood, palette.pitch, "wood"), [palette]);

  useEffect(() => () => {
    grass.dispose();
    floor.dispose();
    wood.dispose();
  }, [grass, floor, wood]);

  useEffect(() => {
    const node = wrapper.current;
    let dragId: number | null = null;
    let lastX = 0;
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
        ballRef.current.position.set(12 + shotProgress * 7, 0.3 + Math.sin(shotProgress * Math.PI) * 3, 13.2 + shotProgress * 2);
      } else {
        ballRef.current.position.set(12, 0.3, 15.1 - game.cricket.marker * 1.9);
      }
    }
    const follow = ready.current ? 1 - Math.exp(-CAMERA_FOLLOW * dt) : 1;
    if (matchMode) {
      cameraTarget.current.set(12, 0.5, 15);
      eyeTarget.current.set(12, 2.6, 10.6);
      aim.current.lerp(cameraTarget.current, follow);
      eye.current.lerp(eyeTarget.current, follow);
    } else {
      const walkingForward = input.forward > CAMERA_ALIGN_MIN_FORWARD && Math.abs(input.right) < input.forward;
      if (game.mode === "play" && game.move !== "idle" && walkingForward && game.clock - lastDrag.current > DRAG_HOLD_SECONDS) {
        const behind = wrapAngle(player.yaw + Math.PI - game.cameraYaw);
        game.cameraYaw = wrapAngle(game.cameraYaw + behind * (1 - Math.exp(-CAMERA_AUTO_ALIGN * dt)));
      }
      const turn = ready.current ? 1 - Math.exp(-CAMERA_TURN_SMOOTH * dt) : 1;
      viewYaw.current = wrapAngle(viewYaw.current + wrapAngle(game.cameraYaw - viewYaw.current) * turn);
      cameraTarget.current.set(player.pos.x, CAMERA_LOOK_HEIGHT, player.pos.z);
      aim.current.lerp(cameraTarget.current, follow);
      eye.current.set(aim.current.x + Math.sin(viewYaw.current) * CAMERA_DISTANCE * game.cameraZoom, 1.2 + (CAMERA_HEIGHT - 1.2) * game.cameraZoom, aim.current.z + Math.cos(viewYaw.current) * CAMERA_DISTANCE * game.cameraZoom);
    }
    state.camera.position.copy(eye.current);
    state.camera.lookAt(aim.current);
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
      <color attach="background" args={[palette.sky]} />
      <fog attach="fog" args={[palette.sky, 22, 75]} />
      <Sky distance={400} sunPosition={[-40, 30, 20]} turbidity={6} rayleigh={1.4} mieCoefficient={0.006} mieDirectionalG={0.85} />
      <ambientLight intensity={0.35} />
      <hemisphereLight args={[palette.sky, palette.grass, 0.9]} />
      <directionalLight ref={sun} position={[-8, 18, 4]} intensity={2.6} color="#fff1d6" castShadow shadow-mapSize={[1024, 1024]} shadow-camera-left={-14} shadow-camera-right={14} shadow-camera-top={14} shadow-camera-bottom={-14} shadow-camera-far={60} shadow-bias={-0.0004} shadow-normalBias={0.02} />
      <Environment resolution={64}>
        <Lightformer intensity={1.5} position={[0, 10, 0]} rotation-x={Math.PI / 2} scale={[30, 30, 1]} />
        <Lightformer intensity={1} color={palette.sky} position={[-15, 5, 0]} rotation-y={Math.PI / 2} scale={[15, 15, 1]} />
      </Environment>
      <mesh position={[12, -0.36, 8]} rotation-x={-Math.PI / 2} receiveShadow>
        <planeGeometry args={[240, 240]} />
        <meshStandardMaterial color={palette.grass} roughness={1} />
      </mesh>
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
      {game.level.barriers.map((barrier) => barrier.look === "door"
        ? <Door key={barrier.id} barrier={barrier} palette={palette} hingeRef={(node) => { if (node === null) { barrierRefs.current.delete(barrier.id); } else { barrierRefs.current.set(barrier.id, node); } }} />
        : <group key={barrier.id} ref={(node) => { if (node !== null) { barrierRefs.current.set(barrier.id, node); } }}><Wall barrier={barrier} palette={palette} /></group>)}
      <ClassroomStructure palette={palette} />
      <ClassroomExtras game={game} />
      <mesh position={[12, 0.8, 0.08]}>
        <boxGeometry args={[5.5, 1.5, 0.15]} />
        <meshStandardMaterial color={palette.chalk} />
      </mesh>
      <group position={[12, 0, 0]}><SceneLabel text="অষ্টম শ্রেণি · অঙ্ক" background={palette.chalk} foreground={palette.paper} y={1.1} /></group>
      <mesh position={[12, 0.4, 1]} castShadow><boxGeometry args={[2, 0.7, 0.6]} /><meshStandardMaterial map={wood} /></mesh>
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
      <Forest trees={TREE_LAYOUT} palette={palette} />
      <Suspense fallback={null}>
        <Loaded onLoad={() => { loaded.current = true; }} />
        {FIELDER_POSITIONS.map(([x, z], index) => {
          const model = FIELDER_MODELS[index];
          if (model === undefined) {
            return null;
          }
          return <group key={`fielder-${index}`} position={[x, 0, z]} rotation-y={Math.PI}><AnimatedPerson url={model} height={1.45} getPose={() => "idle"} /></group>;
        })}
        {game.party.map((person) => <group key={person.id} ref={(node) => { if (node !== null) { actors.current.set(person.id, node); } }} position={[person.pos.x, 0, person.pos.z]}>
          <AnimatedPerson url={FRIEND_MODELS[person.id]} height={1.45} getPose={() => {
            if (game.mode !== "play") {
              return "idle";
            }
            if (person.id === game.active) {
              return game.move === "run" ? "run" : game.move === "walk" || game.move === "crouch" ? "walk" : "idle";
            }
            return dist(person.pos, game.player().pos) > 1.2 ? "walk" : "idle";
          }} />
          <SceneLabel text={person.id === "rafi" ? "রাফি" : person.id === "fatik" ? "ফটিক" : person.id === "tunu" ? "টুনু" : person.id === "motu" ? "বাবু" : "নীরা"} background={person.id === "rafi" ? palette.teal : palette.paper} foreground={person.id === "rafi" ? palette.paper : palette.ink} />
        </group>)}
        {game.guards.map((guard) => <group key={guard.def.id} ref={(node) => { if (node !== null) { actors.current.set(guard.def.id, node); } }}>
          <AnimatedPerson url={GUARD_MODELS[guard.def.kind]} height={guard.def.boss === true || guard.def.kind === "sir" ? 1.7 : 1.6} getPose={() => alertLevel(guard.meter) === "red" ? "run" : guard.wait > 0 ? "idle" : "walk"} />
          <SceneLabel text={guard.def.name} background={palette.paper} foreground={palette.ink} y={1.8} />
          <SightCone guard={guard.def} palette={palette} coneRef={(node) => { if (node !== null) { cones.current.set(guard.def.id, node); } }} />
        </group>)}
        {[[-3, 6], [27, 6], [27, 12], [-3, 13]].map(([x, z], index) => <group key={index} position={[x ?? 0, 0, z ?? 0]} rotation-y={index % 2 === 0 ? 0 : Math.PI}><Model url={houseAsset.url} height={4} /></group>)}
        
      </Suspense>
    </>
  );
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