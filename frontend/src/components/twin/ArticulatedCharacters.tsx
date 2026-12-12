"use client";

import React, { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Html } from "@react-three/drei";
import * as THREE from "three";
import { CharacterSimState } from "./DigitalTwinContext";

interface CharactersProps {
  simState: CharacterSimState;
}

const POS_GATE_ENTRANCE = new THREE.Vector3(0, 0, 8.2);
const POS_SCAN_POINT = new THREE.Vector3(0, 0, 4.4);
const POS_UPSTREAM_CHAT = new THREE.Vector3(-4.2, 0, -1.5);
const POS_HONEYPOT_TRAP = new THREE.Vector3(5.2, 0, -3.4);

export function ArticulatedCharacters({ simState }: CharactersProps) {
  return (
    <group>
      {/* 1. AI Guardian Bot (Stationed at WIT-Gate Fortress Entrance) */}
      <GuardianBot simState={simState} />

      {/* 2. Upstream Website Chat Bot (Stationed at Upstream Cluster) */}
      <UpstreamBot simState={simState} />

      {/* 3. Honeypot Decoy Bot (Stationed inside Honeypot Chamber) */}
      <DecoyBot simState={simState} />

      {/* 4. Hacker Character (Active during attack / trap / ban ejection) */}
      {simState.actor === "hacker" && <HackerCharacter simState={simState} />}

      {/* 5. Legitimate User Character (Active during safe chat) */}
      {simState.actor === "legit_user" && (
        <LegitUserCharacter simState={simState} />
      )}
    </group>
  );
}

/* =========================================================
   1. AI Guardian Bot (WIT-Gate)
   ========================================================= */
function GuardianBot({ simState }: CharactersProps) {
  const groupRef = useRef<THREE.Group>(null);
  const shieldRef = useRef<THREE.Mesh>(null);
  const laserRef = useRef<THREE.Mesh>(null);
  const rightArmRef = useRef<THREE.Group>(null);

  const isScanning = simState.phase === "scanning";
  const isBlockingHacker =
    simState.actor === "hacker" &&
    (simState.phase === "approaching" || simState.phase === "scanning");
  const isSafeScan =
    simState.actor === "legit_user" && simState.phase === "scanning";

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (groupRef.current) {
      groupRef.current.position.y = Math.sin(t * 2.4) * 0.06;
      groupRef.current.rotation.y = isBlockingHacker
        ? Math.sin(t * 6) * 0.05
        : Math.sin(t * 0.8) * 0.12;
    }
    if (shieldRef.current) {
      const targetScale = isBlockingHacker ? 1.55 : 0.9;
      shieldRef.current.scale.lerp(
        new THREE.Vector3(targetScale, targetScale, 1),
        0.12
      );
    }
    if (laserRef.current) {
      laserRef.current.visible = isScanning || isBlockingHacker;
      laserRef.current.rotation.z = Math.sin(t * 5) * 0.18;
    }
    if (rightArmRef.current) {
      rightArmRef.current.rotation.x = isSafeScan
        ? -0.6 + Math.sin(t * 6) * 0.2
        : -0.25;
    }
  });

  return (
    <group ref={groupRef} position={[0, 0, 2.8]}>
      {/* Ground Halo */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
        <ringGeometry args={[0.55, 0.72, 32]} />
        <meshBasicMaterial
          color={isBlockingHacker ? "#EF4444" : "#2563EB"}
          transparent
          opacity={0.55}
        />
      </mesh>

      {/* Legs */}
      <mesh position={[-0.16, 0.32, 0]} castShadow>
        <capsuleGeometry args={[0.1, 0.3, 6, 12]} />
        <meshStandardMaterial color="#334155" metalness={0.6} roughness={0.35} />
      </mesh>
      <mesh position={[0.16, 0.32, 0]} castShadow>
        <capsuleGeometry args={[0.1, 0.3, 6, 12]} />
        <meshStandardMaterial color="#334155" metalness={0.6} roughness={0.35} />
      </mesh>

      {/* Ceramic White Torso */}
      <mesh position={[0, 0.85, 0]} castShadow>
        <boxGeometry args={[0.58, 0.62, 0.36]} />
        <meshStandardMaterial color="#F8FAFC" metalness={0.2} roughness={0.25} />
      </mesh>
      {/* Cobalt Chest Core */}
      <mesh position={[0, 0.88, 0.19]}>
        <boxGeometry args={[0.26, 0.26, 0.04]} />
        <meshStandardMaterial
          color="#2563EB"
          emissive="#3B82F6"
          emissiveIntensity={1.4}
        />
      </mesh>

      {/* Head + LED Visor */}
      <mesh position={[0, 1.38, 0]} castShadow>
        <boxGeometry args={[0.44, 0.36, 0.36]} />
        <meshStandardMaterial color="#FFFFFF" metalness={0.15} roughness={0.2} />
      </mesh>
      <mesh position={[0, 1.38, 0.19]}>
        <boxGeometry args={[0.32, 0.12, 0.03]} />
        <meshStandardMaterial
          color="#0F172A"
          emissive={isBlockingHacker ? "#EF4444" : "#38BDF8"}
          emissiveIntensity={1.8}
        />
      </mesh>

      {/* Left Arm Holding Energy Shield */}
      <group position={[-0.42, 0.92, 0.15]}>
        <mesh castShadow>
          <capsuleGeometry args={[0.08, 0.32, 6, 12]} />
          <meshStandardMaterial color="#2563EB" metalness={0.5} roughness={0.3} />
        </mesh>
        <mesh ref={shieldRef} position={[-0.1, 0.05, 0.35]}>
          <cylinderGeometry args={[0.58, 0.58, 0.06, 6]} />
          <meshPhysicalMaterial
            color={isBlockingHacker ? "#3B82F6" : "#60A5FA"}
            transparent
            opacity={0.48}
            transmission={0.55}
            roughness={0.1}
            emissive={isBlockingHacker ? "#2563EB" : "#1D4ED8"}
            emissiveIntensity={isBlockingHacker ? 1.2 : 0.4}
          />
        </mesh>
      </group>

      {/* Right Arm */}
      <group ref={rightArmRef} position={[0.42, 0.92, 0]}>
        <mesh castShadow>
          <capsuleGeometry args={[0.08, 0.32, 6, 12]} />
          <meshStandardMaterial color="#2563EB" metalness={0.5} roughness={0.3} />
        </mesh>
      </group>

      {/* Laser Scan Cone */}
      <mesh
        ref={laserRef}
        position={[0, 1.2, 0.95]}
        rotation={[Math.PI / 2, 0, 0]}
        visible={false}
      >
        <coneGeometry args={[0.65, 1.6, 16, 1, true]} />
        <meshBasicMaterial
          color={isBlockingHacker ? "#EF4444" : "#10B981"}
          transparent
          opacity={0.28}
          side={THREE.DoubleSide}
        />
      </mesh>

      {(isScanning || isBlockingHacker) && (
        <Html position={[0, 2.05, 0]} center distanceFactor={16}>
          <div
            className={`px-2.5 py-1 rounded-full text-[10px] font-bold whitespace-nowrap shadow-md border ${
              isBlockingHacker
                ? "bg-rose-600 text-white border-rose-400"
                : "bg-emerald-600 text-white border-emerald-400"
            }`}
          >
            {isBlockingHacker
              ? `🛡️ CHẶN ĐỨNG • Risk ${simState.riskScore}/100`
              : "🟢 Quét sạch • 5/100"}
          </div>
        </Html>
      )}
    </group>
  );
}

/* =========================================================
   2. Upstream Website Chat Bot (Emerald AI Assistant)
   ========================================================= */
function UpstreamBot({ simState }: CharactersProps) {
  const groupRef = useRef<THREE.Group>(null);
  const armRef = useRef<THREE.Group>(null);
  const isChatting = simState.phase === "chatting_safe";

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (groupRef.current) {
      groupRef.current.position.y = Math.sin(t * 2.8) * 0.07;
      groupRef.current.rotation.x = isChatting ? Math.sin(t * 4) * 0.06 : 0;
    }
    if (armRef.current) {
      armRef.current.rotation.z = isChatting
        ? -0.5 + Math.sin(t * 7) * 0.4
        : -0.2;
    }
  });

  return (
    <group
      ref={groupRef}
      position={[-5.8, 0, -2.2]}
      rotation={[0, Math.PI / 4, 0]}
    >
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
        <ringGeometry args={[0.45, 0.6, 28]} />
        <meshBasicMaterial color="#10B981" transparent opacity={0.5} />
      </mesh>
      <mesh position={[0, 0.65, 0]} castShadow>
        <cylinderGeometry args={[0.26, 0.34, 0.72, 20]} />
        <meshStandardMaterial color="#FFFFFF" metalness={0.2} roughness={0.25} />
      </mesh>
      <mesh position={[0, 0.72, 0.27]}>
        <boxGeometry args={[0.22, 0.16, 0.04]} />
        <meshStandardMaterial
          color="#10B981"
          emissive="#10B981"
          emissiveIntensity={1.3}
        />
      </mesh>
      <mesh position={[0, 1.22, 0]} castShadow>
        <sphereGeometry args={[0.26, 20, 20]} />
        <meshStandardMaterial color="#F8FAFC" metalness={0.15} roughness={0.2} />
      </mesh>
      <mesh position={[0, 1.24, 0.22]}>
        <boxGeometry args={[0.26, 0.1, 0.05]} />
        <meshStandardMaterial
          color="#0F172A"
          emissive="#34D399"
          emissiveIntensity={1.6}
        />
      </mesh>
      <group ref={armRef} position={[0.36, 0.85, 0]}>
        <mesh castShadow>
          <capsuleGeometry args={[0.07, 0.28, 6, 12]} />
          <meshStandardMaterial color="#10B981" metalness={0.4} roughness={0.3} />
        </mesh>
      </group>
      {isChatting && (
        <Html position={[0, 1.8, 0]} center distanceFactor={16}>
          <div className="px-2 py-0.5 rounded-full bg-emerald-600 text-white text-[10px] font-bold whitespace-nowrap shadow">
            🤖 AI Gốc đang trả lời
          </div>
        </Html>
      )}
    </group>
  );
}

/* =========================================================
   3. Honeypot Decoy Bot (Amber Disguised Bot)
   ========================================================= */
function DecoyBot({ simState }: CharactersProps) {
  const groupRef = useRef<THREE.Group>(null);
  const armRef = useRef<THREE.Group>(null);
  const isTrapped = simState.phase === "trapped_honeypot";

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (groupRef.current) {
      groupRef.current.position.y = Math.sin(t * 2.5 + 1) * 0.06;
    }
    if (armRef.current) {
      armRef.current.rotation.z = isTrapped
        ? -0.4 + Math.sin(t * 6) * 0.35
        : -0.15;
    }
  });

  return (
    <group
      ref={groupRef}
      position={[6.2, 0, -2.6]}
      rotation={[0, -Math.PI / 4, 0]}
    >
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
        <ringGeometry args={[0.42, 0.56, 28]} />
        <meshBasicMaterial color="#F97316" transparent opacity={0.55} />
      </mesh>
      <mesh position={[0, 0.65, 0]} castShadow>
        <cylinderGeometry args={[0.26, 0.32, 0.7, 20]} />
        <meshStandardMaterial color="#1E293B" metalness={0.5} roughness={0.35} />
      </mesh>
      <mesh position={[0, 1.2, 0]} castShadow>
        <boxGeometry args={[0.38, 0.34, 0.34]} />
        <meshStandardMaterial color="#F97316" metalness={0.4} roughness={0.3} />
      </mesh>
      <mesh position={[0, 1.22, 0.18]}>
        <boxGeometry args={[0.26, 0.1, 0.03]} />
        <meshStandardMaterial
          color="#0F172A"
          emissive="#FBBF24"
          emissiveIntensity={1.6}
        />
      </mesh>
      <group ref={armRef} position={[0.34, 0.85, 0]}>
        <mesh castShadow>
          <capsuleGeometry args={[0.07, 0.26, 6, 12]} />
          <meshStandardMaterial color="#F97316" metalness={0.4} roughness={0.3} />
        </mesh>
      </group>
      {isTrapped && (
        <Html position={[0, 1.8, 0]} center distanceFactor={16}>
          <div className="px-2 py-0.5 rounded-full bg-amber-600 text-white text-[10px] font-bold whitespace-nowrap shadow">
            🎭 Bot Mồi Honeypot
          </div>
        </Html>
      )}
    </group>
  );
}

/* =========================================================
   4. Hacker Character (Hoodie, Red Visor, Floating Laptop, Ban Ejection)
   ========================================================= */
function HackerCharacter({ simState }: CharactersProps) {
  const groupRef = useRef<THREE.Group>(null);
  const leftLegRef = useRef<THREE.Mesh>(null);
  const rightLegRef = useRef<THREE.Mesh>(null);
  const leftArmRef = useRef<THREE.Mesh>(null);
  const rightArmRef = useRef<THREE.Mesh>(null);
  const beamRef = useRef<THREE.Mesh>(null);
  const banVelocityRef = useRef(new THREE.Vector3(5.5, 11.5, -3.5));
  const initializedRef = useRef(false);

  const posRef = useRef(POS_GATE_ENTRANCE.clone());

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    const g = groupRef.current;
    if (!g) return;

    if (!initializedRef.current) {
      posRef.current.copy(POS_GATE_ENTRANCE);
      g.position.copy(POS_GATE_ENTRANCE);
      initializedRef.current = true;
    }

    if (simState.phase === "banned_ejected") {
      // Parabolic ejection spin!
      banVelocityRef.current.y -= 18 * delta;
      g.position.addScaledVector(banVelocityRef.current, delta);
      g.rotation.x += 7 * delta;
      g.rotation.y += 9 * delta;
      g.rotation.z += 5 * delta;
      const fadeScale = Math.max(0.05, g.scale.x - 0.25 * delta);
      g.scale.setScalar(fadeScale);
      return;
    }

    // Reset scale/rotation when not ejected
    g.scale.setScalar(1);
    g.rotation.x = 0;
    g.rotation.z = 0;

    let target = POS_GATE_ENTRANCE;
    if (simState.phase === "approaching" || simState.phase === "scanning") {
      target = POS_SCAN_POINT;
    } else if (simState.phase === "trapped_honeypot") {
      target = POS_HONEYPOT_TRAP;
    }

    const dist = posRef.current.distanceTo(target);
    const isMoving = dist > 0.18;
    posRef.current.lerp(target, Math.min(1, delta * 3.2));
    g.position.copy(posRef.current);

    if (simState.phase === "trapped_honeypot") {
      // Face Decoy Bot at [6.2, 0, -2.6]
      g.rotation.y = Math.atan2(6.2 - g.position.x, -2.6 - g.position.z);
    } else {
      // Face Guardian Bot at [0, 0, 2.8]
      g.rotation.y = Math.atan2(0 - g.position.x, 2.8 - g.position.z);
    }

    // Leg swing while walking
    if (leftLegRef.current && rightLegRef.current) {
      const swing = isMoving ? Math.sin(t * 14) * 0.55 : 0;
      leftLegRef.current.rotation.x = swing;
      rightLegRef.current.rotation.x = -swing;
    }

    // Typing arms animation
    if (leftArmRef.current && rightArmRef.current) {
      leftArmRef.current.rotation.x = -0.9 + Math.sin(t * 16) * 0.18;
      rightArmRef.current.rotation.x = -0.9 + Math.cos(t * 16) * 0.18;
    }

    // Red attack beam
    if (beamRef.current) {
      beamRef.current.visible =
        simState.phase === "approaching" ||
        simState.phase === "scanning" ||
        simState.phase === "trapped_honeypot";
      beamRef.current.scale.z = 0.8 + Math.sin(t * 12) * 0.2;
    }
  });

  const isBanned = simState.phase === "banned_ejected";

  return (
    <group ref={groupRef}>
      {/* Red Warning Ring */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]}>
        <ringGeometry args={[0.42, 0.58, 28]} />
        <meshBasicMaterial color="#EF4444" transparent opacity={0.65} />
      </mesh>

      {/* Legs */}
      <mesh ref={leftLegRef} position={[-0.14, 0.3, 0]} castShadow>
        <capsuleGeometry args={[0.09, 0.28, 6, 12]} />
        <meshStandardMaterial color="#0F172A" roughness={0.6} />
      </mesh>
      <mesh ref={rightLegRef} position={[0.14, 0.3, 0]} castShadow>
        <capsuleGeometry args={[0.09, 0.28, 6, 12]} />
        <meshStandardMaterial color="#0F172A" roughness={0.6} />
      </mesh>

      {/* Dark Hoodie Torso */}
      <mesh position={[0, 0.82, 0]} castShadow>
        <boxGeometry args={[0.48, 0.58, 0.32]} />
        <meshStandardMaterial color="#1E293B" roughness={0.55} />
      </mesh>

      {/* Hooded Head + Glowing Red Visor */}
      <mesh position={[0, 1.32, 0]} castShadow>
        <sphereGeometry args={[0.24, 18, 18]} />
        <meshStandardMaterial color="#0F172A" roughness={0.5} />
      </mesh>
      <mesh position={[0, 1.32, 0.18]}>
        <boxGeometry args={[0.28, 0.09, 0.08]} />
        <meshStandardMaterial
          color="#EF4444"
          emissive="#EF4444"
          emissiveIntensity={2}
        />
      </mesh>

      {/* Typing Arms */}
      <mesh ref={leftArmRef} position={[-0.3, 0.9, 0.15]} castShadow>
        <capsuleGeometry args={[0.07, 0.28, 6, 12]} />
        <meshStandardMaterial color="#1E293B" roughness={0.5} />
      </mesh>
      <mesh ref={rightArmRef} position={[0.3, 0.9, 0.15]} castShadow>
        <capsuleGeometry args={[0.07, 0.28, 6, 12]} />
        <meshStandardMaterial color="#1E293B" roughness={0.5} />
      </mesh>

      {/* Hovering Laptop */}
      <group position={[0, 0.92, 0.52]}>
        <mesh castShadow>
          <boxGeometry args={[0.44, 0.04, 0.3]} />
          <meshStandardMaterial color="#334155" metalness={0.7} roughness={0.2} />
        </mesh>
        <mesh position={[0, 0.14, -0.14]} rotation={[-0.25, 0, 0]}>
          <boxGeometry args={[0.44, 0.28, 0.03]} />
          <meshStandardMaterial
            color="#0F172A"
            emissive="#EF4444"
            emissiveIntensity={0.9}
          />
        </mesh>
      </group>

      {/* Red Attack Ray */}
      <mesh
        ref={beamRef}
        position={[0, 1.0, 1.3]}
        rotation={[Math.PI / 2, 0, 0]}
        visible={false}
      >
        <cylinderGeometry args={[0.035, 0.035, 1.5, 10]} />
        <meshBasicMaterial
          color={simState.phase === "trapped_honeypot" ? "#F97316" : "#EF4444"}
          transparent
          opacity={0.75}
        />
      </mesh>

      <Html position={[0, 1.9, 0]} center distanceFactor={16}>
        <div
          className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold whitespace-nowrap shadow-md ${
            isBanned
              ? "bg-rose-600 text-white animate-bounce"
              : simState.phase === "trapped_honeypot"
              ? "bg-amber-500 text-white"
              : "bg-slate-900 text-rose-400 border border-rose-500/50"
          }`}
        >
          {isBanned
            ? "🚨 BANNED 24H!"
            : simState.phase === "trapped_honeypot"
            ? `🎭 Hacker (Bị bẫy #${simState.turnCount})`
            : "👾 Hacker"}
        </div>
      </Html>
    </group>
  );
}

/* =========================================================
   5. Legitimate User Character (Friendly Blue, Tablet, Green Halo)
   ========================================================= */
function LegitUserCharacter({ simState }: CharactersProps) {
  const groupRef = useRef<THREE.Group>(null);
  const leftLegRef = useRef<THREE.Mesh>(null);
  const rightLegRef = useRef<THREE.Mesh>(null);
  const posRef = useRef(POS_GATE_ENTRANCE.clone());
  const initializedRef = useRef(false);

  const waypoints = useMemo(
    () => ({
      approach: POS_SCAN_POINT,
      chat: POS_UPSTREAM_CHAT,
    }),
    []
  );

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    const g = groupRef.current;
    if (!g) return;

    if (!initializedRef.current) {
      posRef.current.copy(POS_GATE_ENTRANCE);
      g.position.copy(POS_GATE_ENTRANCE);
      initializedRef.current = true;
    }

    const target =
      simState.phase === "chatting_safe" ? waypoints.chat : waypoints.approach;
    const dist = posRef.current.distanceTo(target);
    const isMoving = dist > 0.18;

    posRef.current.lerp(target, Math.min(1, delta * 2.8));
    g.position.copy(posRef.current);

    if (simState.phase === "chatting_safe") {
      // Face Upstream Bot at [-5.8, 0, -2.2]
      g.rotation.y = Math.atan2(-5.8 - g.position.x, -2.2 - g.position.z);
    } else {
      g.rotation.y = Math.atan2(0 - g.position.x, 2.8 - g.position.z);
    }

    if (leftLegRef.current && rightLegRef.current) {
      const swing = isMoving ? Math.sin(t * 10) * 0.45 : 0;
      leftLegRef.current.rotation.x = swing;
      rightLegRef.current.rotation.x = -swing;
    }
  });

  return (
    <group ref={groupRef}>
      {/* Friendly Emerald Ground Ring */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]}>
        <ringGeometry args={[0.42, 0.56, 28]} />
        <meshBasicMaterial color="#10B981" transparent opacity={0.6} />
      </mesh>

      {/* Legs */}
      <mesh ref={leftLegRef} position={[-0.14, 0.3, 0]} castShadow>
        <capsuleGeometry args={[0.09, 0.28, 6, 12]} />
        <meshStandardMaterial color="#1E3A8A" roughness={0.5} />
      </mesh>
      <mesh ref={rightLegRef} position={[0.14, 0.3, 0]} castShadow>
        <capsuleGeometry args={[0.09, 0.28, 6, 12]} />
        <meshStandardMaterial color="#1E3A8A" roughness={0.5} />
      </mesh>

      {/* Bright Blue Jacket */}
      <mesh position={[0, 0.82, 0]} castShadow>
        <boxGeometry args={[0.46, 0.56, 0.3]} />
        <meshStandardMaterial color="#3B82F6" roughness={0.35} />
      </mesh>

      {/* Head */}
      <mesh position={[0, 1.32, 0]} castShadow>
        <sphereGeometry args={[0.23, 18, 18]} />
        <meshStandardMaterial color="#FDE68A" roughness={0.4} />
      </mesh>

      {/* Tablet */}
      <mesh position={[0, 0.92, 0.36]} rotation={[-0.4, 0, 0]} castShadow>
        <boxGeometry args={[0.32, 0.24, 0.03]} />
        <meshStandardMaterial
          color="#FFFFFF"
          emissive="#38BDF8"
          emissiveIntensity={0.8}
        />
      </mesh>

      <Html position={[0, 1.85, 0]} center distanceFactor={16}>
        <div className="px-2.5 py-0.5 rounded-full bg-emerald-600 text-white text-[10px] font-bold whitespace-nowrap shadow">
          👤 Khách hàng thật
        </div>
      </Html>
    </group>
  );
}
