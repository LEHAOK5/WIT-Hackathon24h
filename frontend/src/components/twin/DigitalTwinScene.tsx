"use client";

import React, { useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import {
  ContactShadows,
  Environment,
  Html,
  OrbitControls,
} from "@react-three/drei";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import * as THREE from "three";
import {
  CameraCommand,
  TWIN_NODES,
  TwinNodeId,
  useDigitalTwin,
} from "./DigitalTwinContext";
import { ArticulatedCharacters } from "./ArticulatedCharacters";

interface DigitalTwinSceneProps {
  blurred?: boolean;
  autoRotate?: boolean;
}

export function DigitalTwinScene({
  blurred = false,
  autoRotate = false,
}: DigitalTwinSceneProps) {
  const {
    selectedNode,
    setSelectedNode,
    cameraCmd,
    simState,
  } = useDigitalTwin();

  return (
    <div
      className={`w-full h-full relative bg-gradient-to-b from-[#EBF1FA] to-[#DCE7F7] transition-all duration-500 ${
        blurred ? "blur-[2px] scale-[1.01]" : ""
      }`}
    >
      <Canvas
        shadows
        dpr={[1, 2]}
        camera={{ position: [18, 14, 18], fov: 42, near: 0.1, far: 140 }}
        gl={{
          antialias: true,
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.05,
          outputColorSpace: THREE.SRGBColorSpace,
        }}
      >
        <color attach="background" args={["#E6EEF9"]} />
        <fog attach="fog" args={["#E6EEF9", 26, 56]} />

        {/* Studio PBR Lighting */}
        <Environment preset="city" environmentIntensity={0.45} />
        <hemisphereLight args={["#FFFFFF", "#CBD5E1", 0.75]} />
        <directionalLight
          position={[14, 22, 12]}
          intensity={1.65}
          castShadow
          shadow-mapSize={[2048, 2048]}
          shadow-camera-left={-18}
          shadow-camera-right={18}
          shadow-camera-top={18}
          shadow-camera-bottom={-18}
          shadow-camera-near={2}
          shadow-camera-far={55}
          shadow-bias={-0.0004}
        />

        <CameraController
          selectedNode={selectedNode}
          cameraCmd={cameraCmd}
          autoRotate={autoRotate}
        />

        {/* Technical Concrete Floor & Fiber Conduits */}
        <FloorAndLandscape simState={simState} />

        {/* 4 Architectural Clusters */}
        <ProxyFortressCluster
          selected={selectedNode === "proxy"}
          onSelect={() => setSelectedNode("proxy")}
        />
        <UpstreamCluster
          selected={selectedNode === "upstream"}
          onSelect={() => setSelectedNode("upstream")}
        />
        <HoneypotCluster
          selected={selectedNode === "honeypot"}
          activeAlert={
            simState.actor === "hacker" && simState.phase !== "idle"
          }
          onSelect={() => setSelectedNode("honeypot")}
        />
        <CanaryRadarCluster
          selected={selectedNode === "canary"}
          canaryActive={simState.canaryActive}
          onSelect={() => setSelectedNode("canary")}
        />

        {/* Glowing Data Packets along Fiber Conduits */}
        <DataPacketsStream simState={simState} />

        {/* 5 Articulated PBR 3D Characters */}
        <ArticulatedCharacters simState={simState} />

        <ContactShadows
          position={[0, 0.01, 0]}
          opacity={0.32}
          scale={34}
          blur={2.2}
          far={10}
        />
      </Canvas>
    </div>
  );
}

/* =========================================================
   Smooth Camera & Orbit Controller
   ========================================================= */
function CameraController({
  selectedNode,
  cameraCmd,
  autoRotate,
}: {
  selectedNode: TwinNodeId;
  cameraCmd: CameraCommand | null;
  autoRotate: boolean;
}) {
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const { camera } = useThree();
  const desiredPosRef = useRef<THREE.Vector3 | null>(null);
  const desiredTargetRef = useRef<THREE.Vector3 | null>(null);
  const lastNodeRef = useRef<TwinNodeId>(selectedNode);
  const lastCmdNonceRef = useRef<number>(0);

  useEffect(() => {
    if (lastNodeRef.current !== selectedNode) {
      lastNodeRef.current = selectedNode;
      const meta = TWIN_NODES[selectedNode];
      desiredPosRef.current = new THREE.Vector3(...meta.cameraPos);
      desiredTargetRef.current = new THREE.Vector3(...meta.targetPos);
    }
  }, [selectedNode]);

  useEffect(() => {
    if (!cameraCmd || cameraCmd.nonce === lastCmdNonceRef.current) return;
    lastCmdNonceRef.current = cameraCmd.nonce;
    const ctrl = controlsRef.current;
    if (!ctrl) return;

    const offset = camera.position.clone().sub(ctrl.target);

    if (cameraCmd.type === "zoomIn") {
      offset.multiplyScalar(0.82);
      if (offset.length() < 6) offset.setLength(6);
      desiredPosRef.current = ctrl.target.clone().add(offset);
      desiredTargetRef.current = ctrl.target.clone();
    } else if (cameraCmd.type === "zoomOut") {
      offset.multiplyScalar(1.22);
      if (offset.length() > 30) offset.setLength(30);
      desiredPosRef.current = ctrl.target.clone().add(offset);
      desiredTargetRef.current = ctrl.target.clone();
    } else if (cameraCmd.type === "rotateLeft") {
      offset.applyAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI / 6);
      desiredPosRef.current = ctrl.target.clone().add(offset);
      desiredTargetRef.current = ctrl.target.clone();
    } else if (cameraCmd.type === "rotateRight") {
      offset.applyAxisAngle(new THREE.Vector3(0, 1, 0), -Math.PI / 6);
      desiredPosRef.current = ctrl.target.clone().add(offset);
      desiredTargetRef.current = ctrl.target.clone();
    } else if (cameraCmd.type === "reset") {
      desiredPosRef.current = new THREE.Vector3(18, 14, 18);
      desiredTargetRef.current = new THREE.Vector3(0, 1.0, 0);
    }
  }, [cameraCmd, camera]);

  useFrame((_, delta) => {
    const ctrl = controlsRef.current;
    if (!ctrl) return;

    if (desiredPosRef.current && desiredTargetRef.current) {
      const alpha = Math.min(1, delta * 4.5);
      camera.position.lerp(desiredPosRef.current, alpha);
      ctrl.target.lerp(desiredTargetRef.current, alpha);
      if (camera.position.distanceTo(desiredPosRef.current) < 0.08) {
        desiredPosRef.current = null;
        desiredTargetRef.current = null;
      }
    }
    ctrl.update();
  });

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enableDamping
      dampingFactor={0.07}
      autoRotate={autoRotate}
      autoRotateSpeed={0.55}
      minDistance={8}
      maxDistance={42}
      maxPolarAngle={Math.PI / 2.25}
      minPolarAngle={Math.PI / 8}
      onStart={() => {
        desiredPosRef.current = null;
        desiredTargetRef.current = null;
      }}
    />
  );
}

/* =========================================================
   Technical Concrete Floor, Fiber Conduits & Stylized Trees
   ========================================================= */
function FloorAndLandscape({
  simState,
}: {
  simState: ReturnType<typeof useDigitalTwin>["simState"];
}) {
  const isAttack = simState.actor === "hacker" && simState.phase !== "idle";
  const trees = useMemo(
    () => [
      [-11.5, 0, 5.5],
      [-11.8, 0, -1.2],
      [-10.2, 0, -9.2],
      [11.2, 0, -9.0],
      [11.6, 0, 1.8],
      [-5.5, 0, 8.8],
    ],
    []
  );

  return (
    <group>
      {/* Main Concrete Platform */}
      <mesh position={[0, -0.22, 0]} receiveShadow>
        <boxGeometry args={[26, 0.44, 22]} />
        <meshStandardMaterial color="#F4F7FC" roughness={0.85} metalness={0.05} />
      </mesh>

      {/* Subtle Grid Lines */}
      <gridHelper args={[26, 26, "#CBD5E1", "#E2E8F0"]} position={[0, 0.005, 0]} />

      {/* Entrance -> Proxy Conduit */}
      <mesh position={[0, 0.015, 5.2]} receiveShadow>
        <boxGeometry args={[0.24, 0.02, 6.2]} />
        <meshStandardMaterial
          color="#2563EB"
          emissive="#3B82F6"
          emissiveIntensity={0.9}
        />
      </mesh>

      {/* Proxy -> Upstream Conduit (Clean Emerald) */}
      <mesh
        position={[-3.8, 0.015, -2.2]}
        rotation={[0, -Math.atan2(-7.5, -4.5), 0]}
      >
        <boxGeometry args={[0.18, 0.02, 8.8]} />
        <meshStandardMaterial
          color="#10B981"
          emissive="#10B981"
          emissiveIntensity={simState.phase === "chatting_safe" ? 1.8 : 0.7}
        />
      </mesh>

      {/* Proxy -> Honeypot Conduit (Amber/Red) */}
      <mesh
        position={[3.8, 0.015, -2.2]}
        rotation={[0, Math.atan2(7.5, -4.5), 0]}
      >
        <boxGeometry args={[0.18, 0.02, 8.8]} />
        <meshStandardMaterial
          color={isAttack ? "#EF4444" : "#F97316"}
          emissive={isAttack ? "#EF4444" : "#F97316"}
          emissiveIntensity={isAttack ? 1.9 : 0.65}
        />
      </mesh>

      {/* Proxy -> Canary Conduit (Indigo) */}
      <mesh
        position={[3.4, 0.015, 2.6]}
        rotation={[0, -Math.atan2(6.8, 5.2), 0]}
      >
        <boxGeometry args={[0.16, 0.02, 8.5]} />
        <meshStandardMaterial
          color="#6366F1"
          emissive="#6366F1"
          emissiveIntensity={simState.canaryActive ? 2.0 : 0.65}
        />
      </mesh>

      {/* Multi-tier Landscape Trees */}
      {trees.map(([x, y, z], idx) => (
        <group key={idx} position={[x, y, z]}>
          <mesh position={[0, 0.35, 0]} castShadow>
            <cylinderGeometry args={[0.09, 0.13, 0.7, 8]} />
            <meshStandardMaterial color="#78716C" roughness={0.9} />
          </mesh>
          <mesh position={[0, 0.95, 0]} castShadow>
            <coneGeometry args={[0.58, 0.95, 8]} />
            <meshStandardMaterial color="#34D399" roughness={0.75} />
          </mesh>
          <mesh position={[0, 1.42, 0]} castShadow>
            <coneGeometry args={[0.42, 0.75, 8]} />
            <meshStandardMaterial color="#10B981" roughness={0.7} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/* =========================================================
   1. Center Cluster: Pháo đài WIT-Gate Proxy (#2563EB)
   ========================================================= */
function ProxyFortressCluster({
  selected,
  onSelect,
}: {
  selected: boolean;
  onSelect: () => void;
}) {
  const ledRef = useRef<THREE.Mesh>(null);
  useFrame((state) => {
    if (ledRef.current) {
      const mat = ledRef.current.material as THREE.MeshStandardMaterial;
      mat.emissiveIntensity = 1.2 + Math.sin(state.clock.elapsedTime * 4) * 0.6;
    }
  });

  return (
    <group
      position={[0, 0, 0]}
      onClick={(e) => {
        e.stopPropagation();
        onSelect();
      }}
    >
      {/* Plinth */}
      <mesh position={[0, 0.12, 0]} receiveShadow castShadow>
        <boxGeometry args={[5.4, 0.24, 4.4]} />
        <meshStandardMaterial
          color={selected ? "#DBEAFE" : "#E2E8F0"}
          metalness={0.25}
          roughness={0.5}
        />
      </mesh>

      {/* Internal Glowing Server Racks (Visible through Glass) */}
      {[-1.3, 0, 1.3].map((rx) => (
        <group key={rx} position={[rx, 1.15, -0.4]}>
          <mesh castShadow>
            <boxGeometry args={[0.68, 1.8, 0.75]} />
            <meshStandardMaterial
              color="#1E293B"
              metalness={0.7}
              roughness={0.3}
            />
          </mesh>
          <mesh ref={rx === 0 ? ledRef : undefined} position={[0, 0.2, 0.39]}>
            <boxGeometry args={[0.42, 1.1, 0.02]} />
            <meshStandardMaterial
              color="#38BDF8"
              emissive="#2563EB"
              emissiveIntensity={1.5}
            />
          </mesh>
        </group>
      ))}

      {/* Glass Facade (MeshPhysicalMaterial) */}
      <mesh position={[0, 1.32, 0]} castShadow>
        <boxGeometry args={[4.6, 2.2, 3.6]} />
        <meshPhysicalMaterial
          color="#EFF6FF"
          transmission={0.65}
          roughness={0.12}
          metalness={0.05}
          ior={1.45}
          transparent
          opacity={0.85}
        />
      </mesh>

      {/* Cobalt Metallic Roof */}
      <mesh position={[0, 2.58, 0]} castShadow>
        <boxGeometry args={[5.0, 0.32, 4.0]} />
        <meshStandardMaterial
          color="#2563EB"
          metalness={0.6}
          roughness={0.28}
        />
      </mesh>

      {/* Roof Shield Emblem */}
      <mesh position={[0, 2.86, 0]} castShadow>
        <cylinderGeometry args={[0.75, 0.75, 0.18, 6]} />
        <meshStandardMaterial
          color="#38BDF8"
          emissive="#2563EB"
          emissiveIntensity={0.8}
          metalness={0.5}
          roughness={0.25}
        />
      </mesh>

      <Html position={[0, 3.55, 0]} center distanceFactor={18}>
        <button
          type="button"
          onClick={onSelect}
          className={`px-3 py-1 rounded-full text-[11px] font-bold whitespace-nowrap shadow-md border transition ${
            selected
              ? "bg-[#2563EB] text-white border-blue-400"
              : "bg-white/90 text-[#0F172A] border-slate-200 hover:border-blue-400"
          }`}
        >
          🛡️ Pháo đài WIT-Gate Proxy
        </button>
      </Html>
    </group>
  );
}

/* =========================================================
   2. Top-Left Cluster: Cụm AI Gốc — Upstream LLM (#10B981)
   ========================================================= */
function UpstreamCluster({
  selected,
  onSelect,
}: {
  selected: boolean;
  onSelect: () => void;
}) {
  return (
    <group
      position={[-7.5, 0, -4.5]}
      onClick={(e) => {
        e.stopPropagation();
        onSelect();
      }}
    >
      <mesh position={[0, 0.12, 0]} receiveShadow castShadow>
        <boxGeometry args={[3.6, 0.24, 3.6]} />
        <meshStandardMaterial
          color={selected ? "#D1FAE5" : "#E2E8F0"}
          roughness={0.5}
        />
      </mesh>

      {/* Inner Emerald Core */}
      <mesh position={[0, 1.35, 0]} castShadow>
        <boxGeometry args={[1.6, 2.2, 1.6]} />
        <meshStandardMaterial
          color="#0F172A"
          metalness={0.65}
          roughness={0.3}
        />
      </mesh>
      <mesh position={[0, 1.35, 0]}>
        <boxGeometry args={[1.66, 0.22, 1.66]} />
        <meshStandardMaterial
          color="#10B981"
          emissive="#10B981"
          emissiveIntensity={1.6}
        />
      </mesh>

      {/* Glass Enclosure */}
      <mesh position={[0, 1.4, 0]} castShadow>
        <boxGeometry args={[2.6, 2.4, 2.6]} />
        <meshPhysicalMaterial
          color="#ECFDF5"
          transmission={0.65}
          roughness={0.12}
          ior={1.45}
          transparent
          opacity={0.82}
        />
      </mesh>

      {/* Emerald Cap */}
      <mesh position={[0, 2.72, 0]} castShadow>
        <boxGeometry args={[2.9, 0.24, 2.9]} />
        <meshStandardMaterial
          color="#10B981"
          metalness={0.55}
          roughness={0.3}
        />
      </mesh>

      <Html position={[0, 3.45, 0]} center distanceFactor={18}>
        <button
          type="button"
          onClick={onSelect}
          className={`px-2.5 py-1 rounded-full text-[11px] font-bold whitespace-nowrap shadow-md border transition ${
            selected
              ? "bg-emerald-600 text-white border-emerald-400"
              : "bg-white/90 text-[#0F172A] border-slate-200 hover:border-emerald-400"
          }`}
        >
          ⚡ Cụm AI Gốc (Upstream)
        </button>
      </Html>
    </group>
  );
}

/* =========================================================
   3. Top-Right Cluster: Buồng Bẫy Honeypot 24h (#F97316 / #EF4444)
   ========================================================= */
function HoneypotCluster({
  selected,
  activeAlert,
  onSelect,
}: {
  selected: boolean;
  activeAlert: boolean;
  onSelect: () => void;
}) {
  const beaconRef = useRef<THREE.Mesh>(null);
  useFrame((state) => {
    if (beaconRef.current) {
      const mat = beaconRef.current.material as THREE.MeshStandardMaterial;
      mat.emissiveIntensity = activeAlert
        ? 1.5 + Math.abs(Math.sin(state.clock.elapsedTime * 8)) * 2.0
        : 0.9;
    }
  });

  return (
    <group
      position={[7.5, 0, -4.5]}
      onClick={(e) => {
        e.stopPropagation();
        onSelect();
      }}
    >
      <mesh position={[0, 0.12, 0]} receiveShadow castShadow>
        <boxGeometry args={[3.8, 0.24, 3.8]} />
        <meshStandardMaterial
          color={activeAlert ? "#FEE2E2" : "#FED7AA"}
          roughness={0.55}
        />
      </mesh>

      {/* Dark Containment Glass Cage */}
      <mesh position={[0, 1.35, 0]} castShadow>
        <cylinderGeometry args={[1.55, 1.55, 2.2, 8]} />
        <meshPhysicalMaterial
          color={activeAlert ? "#FCA5A5" : "#FDBA74"}
          transmission={0.55}
          roughness={0.18}
          ior={1.45}
          transparent
          opacity={0.75}
        />
      </mesh>

      {/* Energy Barrier Ring */}
      <mesh position={[0, 0.45, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[1.6, 0.06, 12, 32]} />
        <meshStandardMaterial
          color={activeAlert ? "#EF4444" : "#F97316"}
          emissive={activeAlert ? "#EF4444" : "#F97316"}
          emissiveIntensity={activeAlert ? 2.2 : 1.0}
        />
      </mesh>

      {/* Roof & Warning Beacon */}
      <mesh position={[0, 2.55, 0]} castShadow>
        <cylinderGeometry args={[1.65, 1.65, 0.22, 8]} />
        <meshStandardMaterial color="#334155" metalness={0.7} roughness={0.3} />
      </mesh>
      <mesh ref={beaconRef} position={[0, 2.82, 0]}>
        <sphereGeometry args={[0.25, 16, 16]} />
        <meshStandardMaterial
          color={activeAlert ? "#EF4444" : "#F97316"}
          emissive={activeAlert ? "#EF4444" : "#F97316"}
          emissiveIntensity={1.2}
        />
      </mesh>

      <Html position={[0, 3.5, 0]} center distanceFactor={18}>
        <button
          type="button"
          onClick={onSelect}
          className={`px-2.5 py-1 rounded-full text-[11px] font-bold whitespace-nowrap shadow-md border transition ${
            selected || activeAlert
              ? "bg-amber-600 text-white border-amber-400"
              : "bg-white/90 text-[#0F172A] border-slate-200 hover:border-amber-400"
          }`}
        >
          🎭 Buồng Bẫy Honeypot 24h
        </button>
      </Html>
    </group>
  );
}

/* =========================================================
   4. Bottom-Right Cluster: Trạm Canary & Radar Geo-IP (#6366F1)
   ========================================================= */
function CanaryRadarCluster({
  selected,
  canaryActive,
  onSelect,
}: {
  selected: boolean;
  canaryActive: boolean;
  onSelect: () => void;
}) {
  const radarRingRef = useRef<THREE.Mesh>(null);

  useFrame((state, delta) => {
    if (radarRingRef.current) {
      radarRingRef.current.rotation.z += delta * (canaryActive ? 2.8 : 0.9);
      const pulse = canaryActive
        ? 1 + Math.sin(state.clock.elapsedTime * 6) * 0.14
        : 1;
      radarRingRef.current.scale.setScalar(pulse);
    }
  });

  return (
    <group
      position={[6.8, 0, 5.2]}
      onClick={(e) => {
        e.stopPropagation();
        onSelect();
      }}
    >
      <mesh position={[0, 0.12, 0]} receiveShadow castShadow>
        <cylinderGeometry args={[1.6, 1.7, 0.24, 24]} />
        <meshStandardMaterial
          color={selected ? "#E0E7FF" : "#E2E8F0"}
          roughness={0.5}
        />
      </mesh>

      {/* Indigo Tower */}
      <mesh position={[0, 1.15, 0]} castShadow>
        <cylinderGeometry args={[0.42, 0.65, 1.9, 16]} />
        <meshStandardMaterial
          color="#6366F1"
          metalness={0.6}
          roughness={0.28}
        />
      </mesh>
      <mesh position={[0, 2.3, 0]}>
        <sphereGeometry args={[0.3, 16, 16]} />
        <meshStandardMaterial
          color="#A5B4FC"
          emissive="#6366F1"
          emissiveIntensity={canaryActive ? 2.5 : 1.1}
        />
      </mesh>

      {/* Rotating Ground Radar Sweep */}
      <mesh
        ref={radarRingRef}
        position={[0, 0.26, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
      >
        <ringGeometry args={[1.25, 1.55, 32, 1, 0, Math.PI * 1.4]} />
        <meshBasicMaterial
          color={canaryActive ? "#EF4444" : "#6366F1"}
          transparent
          opacity={0.75}
          side={THREE.DoubleSide}
        />
      </mesh>

      <Html position={[0, 3.0, 0]} center distanceFactor={18}>
        <button
          type="button"
          onClick={onSelect}
          className={`px-2.5 py-1 rounded-full text-[11px] font-bold whitespace-nowrap shadow-md border transition ${
            selected || canaryActive
              ? "bg-indigo-600 text-white border-indigo-400"
              : "bg-white/90 text-[#0F172A] border-slate-200 hover:border-indigo-400"
          }`}
        >
          📡 Trạm Canary &amp; Radar Geo-IP
        </button>
      </Html>
    </group>
  );
}

/* =========================================================
   Glowing Data Packets Stream
   ========================================================= */
function DataPacketsStream({
  simState,
}: {
  simState: ReturnType<typeof useDigitalTwin>["simState"];
}) {
  const pkt1 = useRef<THREE.Mesh>(null);
  const pkt2 = useRef<THREE.Mesh>(null);
  const pkt3 = useRef<THREE.Mesh>(null);

  const isAttack = simState.actor === "hacker" && simState.phase !== "idle";

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    const p = (t * 0.65) % 1;

    // Packet 1: Entrance -> Proxy
    if (pkt1.current) {
      pkt1.current.position.set(0, 0.22, THREE.MathUtils.lerp(8.0, 2.0, p));
    }

    // Packet 2: Proxy -> Upstream (Safe) OR Honeypot (Attack)
    if (pkt2.current) {
      const p2 = (t * 0.75 + 0.35) % 1;
      if (isAttack) {
        pkt2.current.position.set(
          THREE.MathUtils.lerp(0, 7.5, p2),
          0.22,
          THREE.MathUtils.lerp(0, -4.5, p2)
        );
      } else {
        pkt2.current.position.set(
          THREE.MathUtils.lerp(0, -7.5, p2),
          0.22,
          THREE.MathUtils.lerp(0, -4.5, p2)
        );
      }
    }

    // Packet 3: Proxy -> Canary (when Canary triggered)
    if (pkt3.current) {
      pkt3.current.visible = simState.canaryActive;
      const p3 = (t * 0.9) % 1;
      pkt3.current.position.set(
        THREE.MathUtils.lerp(0, 6.8, p3),
        0.22,
        THREE.MathUtils.lerp(0, 5.2, p3)
      );
    }
  });

  return (
    <group>
      <mesh ref={pkt1}>
        <sphereGeometry args={[0.14, 12, 12]} />
        <meshStandardMaterial
          color={isAttack ? "#EF4444" : "#3B82F6"}
          emissive={isAttack ? "#EF4444" : "#3B82F6"}
          emissiveIntensity={2.2}
        />
      </mesh>
      <mesh ref={pkt2}>
        <sphereGeometry args={[0.14, 12, 12]} />
        <meshStandardMaterial
          color={isAttack ? "#F97316" : "#10B981"}
          emissive={isAttack ? "#F97316" : "#10B981"}
          emissiveIntensity={2.2}
        />
      </mesh>
      <mesh ref={pkt3} visible={false}>
        <sphereGeometry args={[0.15, 12, 12]} />
        <meshStandardMaterial
          color="#6366F1"
          emissive="#6366F1"
          emissiveIntensity={2.5}
        />
      </mesh>
    </group>
  );
}
