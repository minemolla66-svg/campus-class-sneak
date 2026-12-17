import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import type { ReactElement } from "react";
import type { Group } from "three";

import { AnimatedPerson } from "./person";
import { Model } from "./model";
import type { CityBuildingPlacement } from "../sim/levels/city-prototype";
import { CITY_BUILDINGS } from "../sim/levels/city-prototype";
import { CITY_CHUNK_SIZE, getNearbyCityChunks } from "../sim/city/chunk-grid";
import type { CityChunk } from "../sim/city/chunk-grid";
import type { Vec2 } from "../sim/types";
import type { QualityTier } from "./quality";
import type { ScenePalette } from "./palette";
import { SceneLabel } from "./label";
import { neighborhoodHomes } from "../sim/levels/campus";

const TRAFFIC = [
  { axis: "x", speed: 3.2, lane: 17.1, offset: 0, direction: 1, color: "#3d8d9f", kind: "car" },
  { axis: "x", speed: 2.6, lane: 18.9, offset: 15, direction: -1, color: "#c75d50", kind: "rickshaw" },
  { axis: "z", speed: 2.1, lane: 20.8, offset: 9, direction: 1, color: "#d3a64b", kind: "van" },
  { axis: "z", speed: 2.4, lane: 23.2, offset: 26, direction: -1, color: "#718186", kind: "bike" },
];

const PEDESTRIANS = [
  { color: "#b65a4a", lane: 14.4, offset: 2, direction: 1 },
  { color: "#466f86", lane: 21.6, offset: 18, direction: -1 },
  { color: "#687b55", lane: 14.4, offset: 30, direction: 1 },
];

interface CityEnvironmentProps {
  palette: ScenePalette;
  quality: QualityTier;
  playerPosition: Vec2;
  gameClock: number;
  bellAt: Vec2 | null;
  bellUntil: number;
  neighborhoodBounds: Vec2 | null;
}

function CityChunkStreamer({ playerPosition, quality }: { playerPosition: Vec2; quality: QualityTier }): ReactElement {
  const radius = quality === "low" ? 0 : quality === "medium" ? 1 : 2;
  const chunks = getNearbyCityChunks(playerPosition, radius);
  return <group>
    {chunks.map((chunk) => <CityChunkWorld key={`${chunk.gridX}-${chunk.gridZ}`} chunk={chunk} quality={quality} />)}
  </group>;
}

function CityChunkWorld({ chunk, quality }: { chunk: CityChunk; quality: QualityTier }): ReactElement {
  const originX = chunk.gridX * CITY_CHUNK_SIZE;
  const originZ = chunk.gridZ * CITY_CHUNK_SIZE;
  const road = chunk.kind === "intersection" || chunk.kind === "highway" || chunk.kind === "bridge";
  const water = chunk.kind === "river" || chunk.kind === "pond";
  const green = chunk.kind === "park" || chunk.kind === "field" || chunk.kind === "farmland" || chunk.kind === "cricket";
  const groundColor = water ? "#5f9dab" : road ? "#5d6468" : green ? "#7e9e69" : "#aeb09f";
  const buildingCount = quality === "low" ? 2 : quality === "medium" ? 4 : 6;
  return <group position={[originX, 0, originZ]}>
    <mesh position={[CITY_CHUNK_SIZE / 2, -0.03, CITY_CHUNK_SIZE / 2]} receiveShadow>
      <boxGeometry args={[CITY_CHUNK_SIZE, 0.06, CITY_CHUNK_SIZE]} />
      <meshStandardMaterial color={groundColor} roughness={0.92} />
    </mesh>
    {road && <mesh position={[CITY_CHUNK_SIZE / 2, 0.01, CITY_CHUNK_SIZE / 2]} receiveShadow>
      <boxGeometry args={[CITY_CHUNK_SIZE, 0.02, 12]} />
      <meshStandardMaterial color="#4e5558" roughness={0.88} />
    </mesh>}
    {road && Array.from({ length: 6 }, (_laneIndex, index) => <mesh key={`road-line-${index}`} position={[index * 10 + 5, 0.025, CITY_CHUNK_SIZE / 2]} rotation-x={-Math.PI / 2}>
      <planeGeometry args={[5, 0.18]} />
      <meshBasicMaterial color="#ddd3ad" />
    </mesh>)}
    {quality !== "low" && Array.from({ length: buildingCount }, (_buildingIndex, index) => {
      const x = 8 + (index % 3) * 21;
      const z = 10 + Math.floor(index / 3) * 26;
      return <group key={`chunk-building-${index}`} position={[x, 0, z]}>
        <mesh position-y={2.4} castShadow receiveShadow>
          <boxGeometry args={[10, 4.8, 8]} />
          <meshStandardMaterial color={index % 2 === 0 ? "#cbd0cc" : "#d9cbb9"} roughness={0.82} />
        </mesh>
        {[-3, 3].map((offset) => <mesh key={offset} position={[offset, 2.5, 4.04]}>
          <boxGeometry args={[2.4, 1.8, 0.08]} />
          <meshStandardMaterial color="#91adb6" metalness={0.12} roughness={0.28} />
        </mesh>)}
      </group>;
    })}
    {quality !== "low" && chunk.kind === "school" && <SceneLabel text={chunk.label} background="#406876" foreground="#ffffff" y={6.2} />}
  </group>;
}

export function CityEnvironment({ palette, quality, playerPosition, gameClock, bellAt, bellUntil, neighborhoodBounds }: CityEnvironmentProps): ReactElement {
  const cars = useRef<Array<Group | null>>([]);
  const pedestrians = useRef<Array<Group | null>>([]);
  const pedestrianCount = quality === "low" ? 1 : quality === "medium" ? 2 : 3;
  const trafficCount = quality === "low" ? 2 : quality === "medium" ? 3 : TRAFFIC.length;

  useFrame(({ clock }) => {
    const time = clock.elapsedTime;
    const originX = neighborhoodBounds === null ? Math.floor(playerPosition.x / 60) * 60 : 0;
    const originZ = neighborhoodBounds === null ? Math.floor(playerPosition.z / 60) * 60 : 0;
    TRAFFIC.slice(0, trafficCount).forEach((car, index) => {
      const group = cars.current[index];
      if (group !== null && group !== undefined) {
        const routeLength = neighborhoodBounds === null ? (car.axis === "x" ? 52 : 44) : neighborhoodBounds.x - 8;
        const progress = (time * car.speed + car.offset) % routeLength;
        const distance = car.direction === 1 ? progress + 4 : routeLength - progress + 4;
        group.position.set(neighborhoodBounds !== null || car.axis === "x" ? originX + distance : originX + car.lane, 0, neighborhoodBounds !== null ? (car.direction === 1 ? 38 : 40) : car.axis === "x" ? originZ + car.lane : originZ + distance);
        group.rotation.y = neighborhoodBounds !== null || car.axis === "x"
          ? car.direction === 1 ? Math.PI / 2 : -Math.PI / 2
          : car.direction === 1 ? 0 : Math.PI;
      }
    });
    PEDESTRIANS.slice(0, pedestrianCount).forEach((pedestrian, index) => {
      const group = pedestrians.current[index];
      if (group !== null && group !== undefined) {
        const distance = (time * 0.72 + pedestrian.offset) % 40;
        const x = originX + (pedestrian.direction === 1 ? distance + 2 : 42 - distance);
        const z = neighborhoodBounds === null ? originZ + pedestrian.lane : 43.2;
        const startled = bellAt !== null && gameClock < bellUntil && Math.hypot(x - bellAt.x, z - bellAt.z) < 12;
        const sidestep = startled ? (z < bellAt.z ? -1 : 1) * 2.4 : 0;
        group.position.set(x, 0, z + sidestep);
        group.rotation.y = startled ? (z < bellAt.z ? -Math.PI / 2 : Math.PI / 2) : pedestrian.direction === 1 ? Math.PI / 2 : -Math.PI / 2;
      }
    });
  });

  return <group>
    {neighborhoodBounds === null ? <>
      <CityChunkStreamer playerPosition={playerPosition} quality={quality} />
      <CityRoads palette={palette} />
      {CITY_BUILDINGS.map((building) => <CityBuilding key={building.id} building={building} />)}
    </> : <>
      {neighborhoodHomes(neighborhoodBounds.x, neighborhoodBounds.z).map((rect, index) => {
        const template = CITY_BUILDINGS[index % CITY_BUILDINGS.length];
        if (template === undefined) {
          return null;
        }
        return <CityBuilding key={`neighborhood-${index}`} building={{ ...template, id: `neighborhood-${index}`, at: { x: (rect.x0 + rect.x1) / 2, z: (rect.z0 + rect.z1) / 2 }, width: rect.x1 - rect.x0, depth: rect.z1 - rect.z0 }} />;
      })}
      {[36, 42].map((z) => <mesh key={`footpath-${z}`} position={[neighborhoodBounds.x / 2, 0.07, z]} receiveShadow>
        <boxGeometry args={[neighborhoodBounds.x, 0.14, 0.7]} /><meshStandardMaterial color={palette.paper} roughness={0.92} />
      </mesh>)}
      {Array.from({ length: Math.floor(neighborhoodBounds.x / 10) }, (_, index) => <StreetLight key={`neighborhood-lamp-${index}`} at={[index * 10 + 5, 35.4]} />)}
      {[
        { x: neighborhoodBounds.x / 2, z: neighborhoodBounds.z, width: neighborhoodBounds.x, depth: 0.3 },
        { x: neighborhoodBounds.x, z: neighborhoodBounds.z / 2, width: 0.3, depth: neighborhoodBounds.z },
        { x: 0, z: neighborhoodBounds.z / 2, width: 0.3, depth: neighborhoodBounds.z },
      ].map((edge) => <mesh key={`edge-${edge.x}-${edge.z}`} position={[edge.x, 0.45, edge.z]} receiveShadow>
        <boxGeometry args={[edge.width, 0.9, edge.depth]} /><meshStandardMaterial color={palette.wall} roughness={0.94} />
      </mesh>)}
    </>}
    {TRAFFIC.slice(0, trafficCount).map((car, index) => <group key={`traffic-${index}`} ref={(node) => { cars.current[index] = node; }}>
      <CityTrafficVehicle kind={car.kind} color={car.color} />
    </group>)}
    {PEDESTRIANS.slice(0, pedestrianCount).map((person, index) => <group key={`pedestrian-${index}`} ref={(node) => { pedestrians.current[index] = node; }}>
      <CityPedestrian color={person.color} walking />
    </group>)}
  </group>;
}

function CityTrafficVehicle({ kind, color }: { kind: string; color: string }): ReactElement {
  if (kind === "car") {
    return <CityCar color={color} />;
  }
  if (kind === "bike") {
    return <group>
      {[-0.55, 0.55].map((z) => <mesh key={z} position={[0, 0.25, z]} rotation-y={Math.PI / 2}><torusGeometry args={[0.24, 0.035, 6, 12]} /><meshStandardMaterial color="#252b2d" /></mesh>)}
      <mesh position-y={0.62}><boxGeometry args={[0.1, 0.45, 0.1]} /><meshStandardMaterial color={color} /></mesh>
      <mesh position={[0, 0.9, 0]}><sphereGeometry args={[0.17, 8, 8]} /><meshStandardMaterial color="#bd957e" /></mesh>
    </group>;
  }
  return <group>
    <mesh position-y={kind === "van" ? 0.62 : 0.55} castShadow><boxGeometry args={kind === "van" ? [1.35, 1.15, 2.2] : [1.1, 0.7, 1.6]} /><meshStandardMaterial color={color} roughness={0.64} /></mesh>
    {[-1, 1].map((side) => <mesh key={side} position={[side * 0.58, 0.28, 0]} rotation-z={Math.PI / 2}><cylinderGeometry args={[0.22, 0.22, 0.12, 10]} /><meshStandardMaterial color="#252b2d" /></mesh>)}
  </group>;
}

function CityRoads({ palette }: { palette: ScenePalette }): ReactElement {
  return <group>
    {[14.5, 21.5].map((z) => <mesh key={`sidewalk-${z}`} position={[22, 0.05, z]} receiveShadow>
      <boxGeometry args={[44, 0.1, 0.8]} />
      <meshStandardMaterial color="#c5c6c1" roughness={0.92} />
    </mesh>)}
    {[18.5, 25.5].map((x) => <mesh key={`cross-sidewalk-${x}`} position={[x, 0.05, 18]} receiveShadow>
      <boxGeometry args={[0.8, 0.1, 36]} />
      <meshStandardMaterial color="#c5c6c1" roughness={0.92} />
    </mesh>)}
    {Array.from({ length: 10 }, (_, index) => <mesh key={`lane-${index}`} position={[2.5 + index * 4.3, 0.012, 18]} rotation-x={-Math.PI / 2}>
      <planeGeometry args={[2, 0.12]} />
      <meshBasicMaterial color="#e2d8af" />
    </mesh>)}
    {Array.from({ length: 8 }, (_, index) => <mesh key={`crossing-${index}`} position={[20 + index * 0.65, 0.02, 15.55]} rotation-x={-Math.PI / 2}>
      <planeGeometry args={[0.32, 0.72]} />
      <meshBasicMaterial color={palette.paper} />
    </mesh>)}
    {[-1, 1].flatMap((direction) => [5, 17, 29, 41].map((x) => <StreetLight key={`lamp-${direction}-${x}`} at={[x, direction < 0 ? 14 : 22]} />))}
    {[{ x: 16.8, z: 16.1 }, { x: 27.1, z: 19.9 }].map((at) => <mesh key={`drain-${at.x}`} position={[at.x, 0.025, at.z]} rotation-x={-Math.PI / 2}>
      <circleGeometry args={[0.42, 12]} />
      <meshStandardMaterial color="#596064" roughness={0.9} />
    </mesh>)}
  </group>;
}

function StreetLight({ at }: { at: [number, number] }): ReactElement {
  return <group position={[at[0], 0, at[1]]}>
    <mesh position-y={1.7} castShadow><cylinderGeometry args={[0.055, 0.08, 3.4, 6]} /><meshStandardMaterial color="#465158" metalness={0.58} roughness={0.42} /></mesh>
    <mesh position={[0.3, 3.25, 0]} castShadow><boxGeometry args={[0.68, 0.07, 0.07]} /><meshStandardMaterial color="#465158" metalness={0.58} roughness={0.42} /></mesh>
    <mesh position={[0.62, 3.18, 0]}><boxGeometry args={[0.22, 0.12, 0.18]} /><meshStandardMaterial color="#fff1c8" emissive="#f5d992" emissiveIntensity={0.3} roughness={0.28} /></mesh>
  </group>;
}

function CityBuilding({ building }: { building: CityBuildingPlacement }): ReactElement {
  const { at, width, depth, height, floors, kind, facade, label, modelUrl } = building;
  if (modelUrl !== undefined) {
    return <group position={[at.x, 0, at.z]} scale={[width / 6, 1, depth / 5]}>
      <Model url={modelUrl} height={height} />
    </group>;
  }
  const columns = Math.max(2, Math.floor(width / 1.5));
  const floorHeight = height / floors;
  return <group position={[at.x, 0, at.z]}>
    <mesh position-y={height / 2} castShadow receiveShadow>
      <boxGeometry args={[width, height, depth]} />
      <meshStandardMaterial color={facade} roughness={0.84} />
    </mesh>
    {Array.from({ length: floors }, (_, floor) => <mesh key={`floor-band-${floor}`} position={[0, floor * floorHeight, depth / 2 + 0.025]}>
      <boxGeometry args={[width + 0.08, 0.1, 0.08]} />
      <meshStandardMaterial color="#b4b8b5" roughness={0.78} />
    </mesh>)}
    {Array.from({ length: floors }, (_floorIndex, floor) => Array.from({ length: columns }, (_columnIndex, column) => {
      const x = (column - (columns - 1) / 2) * (width / (columns + 1));
      const y = floor * floorHeight + floorHeight * 0.58;
      const windowHeight = Math.min(0.7, floorHeight * 0.46);
      return <group key={`window-${floor}-${column}`} position={[x, y, depth / 2 + 0.035]}>
        <mesh><boxGeometry args={[0.68, windowHeight + 0.14, 0.08]} /><meshStandardMaterial color="#59686c" metalness={0.22} roughness={0.48} /></mesh>
        <mesh position-z={0.045}><boxGeometry args={[0.54, windowHeight, 0.025]} /><meshStandardMaterial color="#94b7c1" metalness={0.25} roughness={0.24} /></mesh>
        <mesh position-x={0.02} position-z={0.06}><boxGeometry args={[0.025, windowHeight, 0.02]} /><meshStandardMaterial color="#66777a" metalness={0.28} roughness={0.4} /></mesh>
      </group>;
    }))}
    <mesh position-y={height + 0.08} castShadow>
      <boxGeometry args={[width + 0.2, 0.16, depth + 0.2]} />
      <meshStandardMaterial color="#aeb6b8" roughness={0.8} />
    </mesh>
    {kind !== "apartment" && kind !== "school" && <group position={[0, 0, depth / 2 + 0.06]}>
      <mesh position={[width * 0.25, 0.98, 0]} castShadow><boxGeometry args={[0.72, 1.92, 0.14]} /><meshStandardMaterial color="#705443" roughness={0.7} /></mesh>
      <mesh position={[width * 0.25 + 0.2, 0.98, 0.09]}><sphereGeometry args={[0.035, 6, 6]} /><meshStandardMaterial color="#d1b26c" metalness={0.62} roughness={0.32} /></mesh>
    </group>}
    {kind === "apartment" && Array.from({ length: Math.max(0, floors - 1) }, (_balconyIndex, index) => {
      const floor = index + 1;
      const y = floor * floorHeight + 0.1;
      return <group key={`balcony-${floor}`} position={[0, y, depth / 2 + 0.42]}>
        <mesh position-y={-0.18} castShadow><boxGeometry args={[width * 0.88, 0.14, 0.72]} /><meshStandardMaterial color="#aab1b2" roughness={0.72} /></mesh>
        <mesh position-y={0.18}><boxGeometry args={[width * 0.86, 0.06, 0.06]} /><meshStandardMaterial color="#687579" metalness={0.42} roughness={0.42} /></mesh>
        {[-1, 1].map((side) => <mesh key={side} position={[side * width * 0.43, 0, 0]}><boxGeometry args={[0.06, 0.46, 0.06]} /><meshStandardMaterial color="#687579" metalness={0.42} roughness={0.42} /></mesh>)}
        {Array.from({ length: 5 }, (_, post) => <mesh key={post} position={[(post - 2) * width * 0.14, 0, 0]}><boxGeometry args={[0.035, 0.42, 0.035]} /><meshStandardMaterial color="#687579" metalness={0.42} roughness={0.42} /></mesh>)}
      </group>;
    })}
    {kind === "apartment" && <mesh position={[width * 0.28, height + 0.55, -depth * 0.18]} castShadow>
      <cylinderGeometry args={[0.48, 0.48, 0.9, 10]} />
      <meshStandardMaterial color="#a6b0b0" roughness={0.78} />
    </mesh>}
    {kind === "shop" && <mesh position={[0, 2.55, depth / 2 + 0.04]}>
      <boxGeometry args={[width * 0.82, 0.48, 0.08]} />
      <meshStandardMaterial color="#4d8190" roughness={0.5} />
    </mesh>}
    {kind === "school" && <mesh position={[0, height + 0.42, depth / 2]}>
      <boxGeometry args={[width * 0.72, 0.45, 0.12]} />
      <meshStandardMaterial color="#406876" roughness={0.5} />
    </mesh>}
    {label !== undefined && <SceneLabel text={label} background="#406876" foreground="#ffffff" y={height + 0.52} />}
  </group>;
}

function CityCar({ color }: { color: string }): ReactElement {
  return <group>
    <mesh position-y={0.48} castShadow>
      <boxGeometry args={[1.15, 0.54, 2.2]} />
      <meshStandardMaterial color={color} metalness={0.22} roughness={0.42} />
    </mesh>
    <mesh position={[0, 0.84, -0.12]} castShadow>
      <boxGeometry args={[0.9, 0.42, 1.1]} />
      <meshStandardMaterial color="#a9c5cd" metalness={0.1} roughness={0.3} />
    </mesh>
    {[-1, 1].map((side) => <group key={`lights-${side}`}>
      <mesh position={[side * 0.42, 0.48, 1.105]}><boxGeometry args={[0.16, 0.12, 0.035]} /><meshStandardMaterial color="#f4e7bf" emissive="#d4b86a" emissiveIntensity={0.18} /></mesh>
      <mesh position={[side * 0.42, 0.48, -1.105]}><boxGeometry args={[0.16, 0.12, 0.035]} /><meshStandardMaterial color="#9a413d" emissive="#6d201e" emissiveIntensity={0.12} /></mesh>
    </group>)}
    {[-1, 1].flatMap((side) => [-0.68, 0.68].map((z) => <mesh key={`${side}-${z}`} position={[side * 0.58, 0.29, z]} rotation-z={Math.PI / 2}>
      <cylinderGeometry args={[0.22, 0.22, 0.12, 8]} />
      <meshStandardMaterial color="#292e32" roughness={0.9} />
    </mesh>))}
  </group>;
}

export function CityPedestrian({ color, modelUrl, walking = false }: { color: string; modelUrl?: string; walking?: boolean }): ReactElement {
  if (modelUrl !== undefined) {
    return <AnimatedPerson url={modelUrl} height={1.55} getPose={() => "walk"} />;
  }
  return <ProceduralCityPedestrian color={color} walking={walking} />;
}

function ProceduralCityPedestrian({ color, walking }: { color: string; walking: boolean }): ReactElement {
  const leftArm = useRef<Group>(null);
  const rightArm = useRef<Group>(null);
  const leftLeg = useRef<Group>(null);
  const rightLeg = useRef<Group>(null);
  useFrame(({ clock }) => {
    const swing = walking ? Math.sin(clock.elapsedTime * 6.5) * 0.38 : 0;
    if (leftArm.current !== null) {
      leftArm.current.rotation.x = swing;
    }
    if (rightArm.current !== null) {
      rightArm.current.rotation.x = -swing;
    }
    if (leftLeg.current !== null) {
      leftLeg.current.rotation.x = -swing;
    }
    if (rightLeg.current !== null) {
      rightLeg.current.rotation.x = swing;
    }
  });
  return <group>
    <mesh position-y={0.88} castShadow>
      <capsuleGeometry args={[0.22, 0.62, 4, 8]} />
      <meshStandardMaterial color={color} roughness={0.82} />
    </mesh>
    <mesh position-y={1.43} castShadow>
      <sphereGeometry args={[0.2, 8, 8]} />
      <meshStandardMaterial color="#c99b7c" roughness={0.92} />
    </mesh>
    <group ref={leftArm} position={[-0.3, 1.08, 0]}><mesh position-y={-0.22} castShadow><capsuleGeometry args={[0.075, 0.42, 4, 6]} /><meshStandardMaterial color={color} roughness={0.82} /></mesh></group>
    <group ref={rightArm} position={[0.3, 1.08, 0]}><mesh position-y={-0.22} castShadow><capsuleGeometry args={[0.075, 0.42, 4, 6]} /><meshStandardMaterial color={color} roughness={0.82} /></mesh></group>
    <group ref={leftLeg} position={[-0.12, 0.48, 0]}><mesh position-y={-0.23} castShadow><capsuleGeometry args={[0.08, 0.38, 4, 6]} /><meshStandardMaterial color="#33383c" roughness={0.9} /></mesh></group>
    <group ref={rightLeg} position={[0.12, 0.48, 0]}><mesh position-y={-0.23} castShadow><capsuleGeometry args={[0.08, 0.38, 4, 6]} /><meshStandardMaterial color="#33383c" roughness={0.9} /></mesh></group>
  </group>;
}
