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
      {/* 1. AI Guardian Bot (Patrols gate in idle, shields & clashes during attacks) */}
      <GuardianBot simState={simState} />

      {/* 2. Upstream Website Chat Bot (Strolls plaza in idle, chats warmly with LegitUser) */}
      <UpstreamBot simState={simState} />

      {/* 3. Honeypot Decoy Bot (Paces near Honeypot in idle, spars with Hacker when trapped) */}
      <DecoyBot simState={simState} />

      {/* 4. Ambient Campus Visitor (Strolls freely when idle so the world feels alive) */}
      {simState.phase === "idle" && <AmbientCampusWalker />}

      {/* 5. Hacker Character (Active during attack / trap / ban ejection) */}
      {simState.actor === "hacker" && <HackerCharacter simState={simState} />}

      {/* 6. Legitimate User Character (Active during safe chat) */}
      {simState.actor === "legit_user" && (
        <LegitUserCharacter simState={simState} />
      )}

      {/* 7. Flying Energy Bolts & Impact Shockwaves */}
      <BattleProjectiles simState={simState} />
    </group>
  );
}

/* =========================================================
   Flying Projectiles & Shockwave Rings (Movie-style interaction)
   ========================================================= */
function BattleProjectiles({ simState }: CharactersProps) {
  const boltRefs = [
    useRef<THREE.Mesh>(null),
    useRef<THREE.Mesh>(null),
    useRef<THREE.Mesh>(null),
  ];
  const clashRingRef = useRef<THREE.Mesh>(null);

  const isHackerAttack =
    simState.actor === "hacker" &&
    (simState.phase === "approaching" || simState.phase === "scanning");
  const isHoneypotDuel =
    simState.actor === "hacker" && simState.phase === "trapped_honeypot";
  const isSafeChat =
    simState.actor === "legit_user" && simState.phase === "chatting_safe";
  const isBanned = simState.phase === "banned_ejected";

  useFrame((state) => {
    const t = state.clock.elapsedTime;

    boltRefs.forEach((ref, i) => {
      const m = ref.current;
      if (!m) return;
      const p = (t * 1.9 + i * 0.33) % 1;

      if (isHackerAttack) {
        m.visible = true;
        // Rapid red bolts from Hacker [0, 1.0, 4.4] -> Guardian Shield [0, 1.0, 2.8]
        m.position.set(
          Math.sin(t * 8 + i) * 0.18,
          1.05 + Math.sin(p * Math.PI) * 0.2,
          THREE.MathUtils.lerp(4.4, 2.9, p)
        );
      } else if (isHoneypotDuel) {
        m.visible = true;
        // Alternating orange/amber bolts between Hacker [5.2, -3.4] and DecoyBot [6.2, -2.6]
        const forward = i % 2 === 0;
        const from = forward ? [5.2, -3.4] : [6.2, -2.6];
        const to = forward ? [6.2, -2.6] : [5.2, -3.4];
        m.position.set(
          THREE.MathUtils.lerp(from[0], to[0], p),
          1.05 + Math.sin(p * Math.PI) * 0.35,
          THREE.MathUtils.lerp(from[1], to[1], p)
        );
      } else if (isSafeChat) {
        m.visible = true;
        // Gentle emerald/cyan orbs between LegitUser [-4.2, -1.5] and UpstreamBot [-5.8, -2.2]
        const forward = i % 2 === 0;
        const from = forward ? [-4.2, -1.5] : [-5.8, -2.2];
        const to = forward ? [-5.8, -2.2] : [-4.2, -1.5];
        m.position.set(
          THREE.MathUtils.lerp(from[0], to[0], p),
          1.1 + Math.sin(p * Math.PI) * 0.45,
          THREE.MathUtils.lerp(from[1], to[1], p)
        );
      } else {
        m.visible = false;
      }
    });

    if (clashRingRef.current) {
      if (isHackerAttack || isBanned) {
        clashRingRef.current.visible = true;
        const s = 0.5 + ((t * 2.6) % 1) * 1.9;
        clashRingRef.current.scale.setScalar(s);
        clashRingRef.current.position.set(
          isBanned ? 5.2 : 0,
          isBanned ? 0.25 : 1.05,
          isBanned ? -3.4 : 2.95
        );
        clashRingRef.current.rotation.x = isBanned ? Math.PI / 2 : 0;
      } else {
        clashRingRef.current.visible = false;
      }
    }
  });

  const boltColor = isHackerAttack
    ? "#EF4444"
    : isHoneypotDuel
    ? "#F97316"
    : "#10B981";

  return (
    <group>
      {boltRefs.map((ref, idx) => (
        <mesh key={idx} ref={ref} visible={false}>
          <sphereGeometry args={[0.12, 10, 10]} />
          <meshStandardMaterial
            color={boltColor}
            emissive={boltColor}
            emissiveIntensity={2.5}
          />
        </mesh>
      ))}

      <mesh ref={clashRingRef} visible={false}>
        <ringGeometry args={[0.45, 0.58, 28]} />
        <meshBasicMaterial
          color={isBanned ? "#EF4444" : "#38BDF8"}
          transparent
          opacity={0.7}
          side={THREE.DoubleSide}
        />
      </mesh>
    </group>
  );
}

/* =========================================================
   Ambient Free-Roaming Campus Walker (Idle Life)
   ========================================================= */
function AmbientCampusWalker() {
  const groupRef = useRef<THREE.Group>(null);
  const leftLegRef = useRef<THREE.Mesh>(null);
  const rightLegRef = useRef<THREE.Mesh>(null);
  const leftArmRef = useRef<THREE.Mesh>(null);
  const rightArmRef = useRef<THREE.Mesh>(null);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    const g = groupRef.current;
    if (!g) return;

    // Walk in a smooth figure-8/oval across the front plaza
    const x = Math.sin(t * 0.45) * 4.8;
    const z = 5.8 + Math.cos(t * 0.9) * 1.4;
    const dx = Math.cos(t * 0.45) * 4.8 * 0.45;
    const dz = -Math.sin(t * 0.9) * 1.4 * 0.9;

    g.position.set(x, Math.abs(Math.sin(t * 6)) * 0.04, z);
    g.rotation.y = Math.atan2(dx, dz);

    const swing = Math.sin(t * 6) * 0.45;
    if (leftLegRef.current && rightLegRef.current) {
      leftLegRef.current.rotation.x = swing;
      rightLegRef.current.rotation.x = -swing;
    }
    if (leftArmRef.current && rightArmRef.current) {
      leftArmRef.current.rotation.x = -swing * 0.7;
      rightArmRef.current.rotation.x = swing * 0.7;
    }
  });

  return (
    <group ref={groupRef}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
        <ringGeometry args={[0.35, 0.48, 24]} />
        <meshBasicMaterial color="#60A5FA" transparent opacity={0.45} />
      </mesh>
      <mesh ref={leftLegRef} position={[-0.12, 0.28, 0]} castShadow>
        <capsuleGeometry args={[0.08, 0.26, 6, 10]} />
        <meshStandardMaterial color="#334155" roughness={0.5} />
      </mesh>
      <mesh ref={rightLegRef} position={[0.12, 0.28, 0]} castShadow>
        <capsuleGeometry args={[0.08, 0.26, 6, 10]} />
        <meshStandardMaterial color="#334155" roughness={0.5} />
      </mesh>
      <mesh position={[0, 0.78, 0]} castShadow>
        <boxGeometry args={[0.42, 0.52, 0.28]} />
        <meshStandardMaterial color="#60A5FA" roughness={0.35} />
      </mesh>
      <mesh position={[0, 1.24, 0]} castShadow>
        <sphereGeometry args={[0.21, 16, 16]} />
        <meshStandardMaterial color="#FDE68A" roughness={0.4} />
      </mesh>
      <mesh ref={leftArmRef} position={[-0.28, 0.82, 0]} castShadow>
        <capsuleGeometry args={[0.06, 0.24, 6, 10]} />
        <meshStandardMaterial color="#3B82F6" roughness={0.4} />
      </mesh>
      <mesh ref={rightArmRef} position={[0.28, 0.82, 0]} castShadow>
        <capsuleGeometry args={[0.06, 0.24, 6, 10]} />
        <meshStandardMaterial color="#3B82F6" roughness={0.4} />
      </mesh>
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
  const leftLegRef = useRef<THREE.Mesh>(null);
  const rightLegRef = useRef<THREE.Mesh>(null);

  const isScanning = simState.phase === "scanning";
  const isBlockingHacker =
    simState.actor === "hacker" &&
    (simState.phase === "approaching" || simState.phase === "scanning");
  const isSafeScan =
    simState.actor === "legit_user" && simState.phase === "scanning";

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    const g = groupRef.current;
    if (!g) return;

    if (simState.phase === "idle") {
      // Patrol back and forth in front of the gate
      const targetX = Math.sin(t * 0.6) * 2.0;
      const dx = Math.cos(t * 0.6) * 2.0 * 0.6;
      g.position.x = THREE.MathUtils.lerp(g.position.x, targetX, delta * 3);
      g.position.z = THREE.MathUtils.lerp(g.position.z, 2.8, delta * 3);
      g.position.y = Math.abs(Math.sin(t * 5)) * 0.05;
      g.rotation.y = dx > 0 ? Math.PI / 4 : -Math.PI / 4;
      if (leftLegRef.current && rightLegRef.current) {
        leftLegRef.current.rotation.x = Math.sin(t * 5) * 0.35;
        rightLegRef.current.rotation.x = -Math.sin(t * 5) * 0.35;
      }
    } else {
      g.position.x = THREE.MathUtils.lerp(g.position.x, 0, delta * 5);
      g.position.z = THREE.MathUtils.lerp(
        g.position.z,
        isBlockingHacker ? 3.0 : 2.8,
        delta * 5
      );
      g.position.y = Math.sin(t * 3) * 0.05;
      g.rotation.y = isBlockingHacker
        ? Math.sin(t * 10) * 0.08
        : Math.sin(t * 1.2) * 0.15;
      if (leftLegRef.current && rightLegRef.current) {
        leftLegRef.current.rotation.x = 0;
        rightLegRef.current.rotation.x = 0;
      }
    }

    if (shieldRef.current) {
      const targetScale = isBlockingHacker ? 1.65 : 0.95;
      shieldRef.current.scale.lerp(
        new THREE.Vector3(targetScale, targetScale, 1),
        0.14
      );
    }
    if (laserRef.current) {
      laserRef.current.visible = isScanning || isBlockingHacker;
      laserRef.current.rotation.z = Math.sin(t * 6) * 0.22;
    }
    if (rightArmRef.current) {
      rightArmRef.current.rotation.x = isSafeScan
        ? -0.7 + Math.sin(t * 7) * 0.25
        : isBlockingHacker
        ? -0.9 + Math.sin(t * 12) * 0.2
        : -0.25 + Math.sin(t * 3) * 0.15;
    }
  });

  return (
    <group ref={groupRef} position={[0, 0, 2.8]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
        <ringGeometry args={[0.55, 0.72, 32]} />
        <meshBasicMaterial
          color={isBlockingHacker ? "#EF4444" : "#2563EB"}
          transparent
          opacity={0.55}
        />
      </mesh>

      <mesh ref={leftLegRef} position={[-0.16, 0.32, 0]} castShadow>
        <capsuleGeometry args={[0.1, 0.3, 6, 12]} />
        <meshStandardMaterial color="#334155" metalness={0.6} roughness={0.35} />
      </mesh>
      <mesh ref={rightLegRef} position={[0.16, 0.32, 0]} castShadow>
        <capsuleGeometry args={[0.1, 0.3, 6, 12]} />
        <meshStandardMaterial color="#334155" metalness={0.6} roughness={0.35} />
      </mesh>

      <mesh position={[0, 0.85, 0]} castShadow>
        <boxGeometry args={[0.58, 0.62, 0.36]} />
        <meshStandardMaterial color="#F8FAFC" metalness={0.2} roughness={0.25} />
      </mesh>
      <mesh position={[0, 0.88, 0.19]}>
        <boxGeometry args={[0.26, 0.26, 0.04]} />
        <meshStandardMaterial
          color="#2563EB"
          emissive="#3B82F6"
          emissiveIntensity={1.4}
        />
      </mesh>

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
            opacity={0.52}
            transmission={0.55}
            roughness={0.1}
            emissive={isBlockingHacker ? "#2563EB" : "#1D4ED8"}
            emissiveIntensity={isBlockingHacker ? 1.4 : 0.45}
          />
        </mesh>
      </group>

      <group ref={rightArmRef} position={[0.42, 0.92, 0]}>
        <mesh castShadow>
          <capsuleGeometry args={[0.08, 0.32, 6, 12]} />
          <meshStandardMaterial color="#2563EB" metalness={0.5} roughness={0.3} />
        </mesh>
      </group>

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
          opacity={0.32}
          side={THREE.DoubleSide}
        />
      </mesh>

      {(isScanning || isBlockingHacker) && (
        <Html position={[0, 2.05, 0]} center distanceFactor={20}>
          <div
            className={`px-2.5 py-1 rounded-full text-[10px] font-bold whitespace-nowrap shadow-md border ${
              isBlockingHacker
                ? "bg-rose-600 text-white border-rose-400"
                : "bg-emerald-600 text-white border-emerald-400"
            }`}
          >
            {isBlockingHacker
              ? `🛡️ ĐỠ ĐÒN • Risk ${simState.riskScore}/100`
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
      if (simState.phase === "idle") {
        groupRef.current.position.x = -5.8 + Math.sin(t * 0.7) * 0.8;
        groupRef.current.position.z = -2.2 + Math.cos(t * 0.7) * 0.6;
        groupRef.current.rotation.y = Math.PI / 4 + Math.sin(t * 0.7) * 0.5;
      } else {
        groupRef.current.position.x = -5.8;
        groupRef.current.position.z = -2.2;
        groupRef.current.rotation.y = Math.PI / 4;
      }
      groupRef.current.position.y = Math.sin(t * 3) * 0.08;
      groupRef.current.rotation.x = isChatting ? Math.sin(t * 5) * 0.08 : 0;
    }
    if (armRef.current) {
      armRef.current.rotation.z = isChatting
        ? -0.5 + Math.sin(t * 8) * 0.45
        : -0.25 + Math.sin(t * 2.5) * 0.2;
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
        <Html position={[0, 1.8, 0]} center distanceFactor={20}>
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
      if (simState.phase === "idle") {
        groupRef.current.position.x = 6.2 + Math.cos(t * 0.75) * 0.7;
        groupRef.current.position.z = -2.6 + Math.sin(t * 0.75) * 0.6;
        groupRef.current.rotation.y = -Math.PI / 4 + Math.cos(t * 0.75) * 0.5;
      } else {
        groupRef.current.position.x = 6.2;
        groupRef.current.position.z = -2.6;
        groupRef.current.rotation.y = -Math.PI / 4;
      }
      groupRef.current.position.y = Math.sin(t * 2.8 + 1) * 0.07;
    }
    if (armRef.current) {
      armRef.current.rotation.z = isTrapped
        ? -0.4 + Math.sin(t * 9) * 0.45
        : -0.2 + Math.sin(t * 2.2) * 0.2;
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
        <Html position={[0, 1.8, 0]} center distanceFactor={20}>
          <div className="px-2 py-0.5 rounded-full bg-amber-600 text-white text-[10px] font-bold whitespace-nowrap shadow">
            🎭 Bot Mồi đang đánh lừa
          </div>
        </Html>
      )}
    </group>
  );
}

/* =========================================================
   4. Hacker Character (Strafing, Attacking, Duelling, Ban Ejection)
   ========================================================= */
function HackerCharacter({ simState }: CharactersProps) {
  const groupRef = useRef<THREE.Group>(null);
  const leftLegRef = useRef<THREE.Mesh>(null);
  const rightLegRef = useRef<THREE.Mesh>(null);
  const leftArmRef = useRef<THREE.Mesh>(null);
  const rightArmRef = useRef<THREE.Mesh>(null);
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
      banVelocityRef.current.y -= 18 * delta;
      g.position.addScaledVector(banVelocityRef.current, delta);
      g.rotation.x += 7 * delta;
      g.rotation.y += 9 * delta;
      g.rotation.z += 5 * delta;
      const fadeScale = Math.max(0.05, g.scale.x - 0.25 * delta);
      g.scale.setScalar(fadeScale);
      return;
    }

    g.scale.setScalar(1);
    g.rotation.x = 0;
    g.rotation.z = 0;

    const target = new THREE.Vector3();
    if (simState.phase === "approaching" || simState.phase === "scanning") {
      // Aggressive strafe in front of Guardian
      target.set(Math.sin(t * 4) * 0.75, 0, POS_SCAN_POINT.z);
    } else if (simState.phase === "trapped_honeypot") {
      // Circle/pace inside Honeypot facing DecoyBot
      target.set(
        POS_HONEYPOT_TRAP.x + Math.sin(t * 2.4) * 0.55,
        0,
        POS_HONEYPOT_TRAP.z + Math.cos(t * 2.4) * 0.45
      );
    } else {
      target.copy(POS_GATE_ENTRANCE);
    }

    const dist = posRef.current.distanceTo(target);
    const isMoving = dist > 0.14;
    posRef.current.lerp(target, Math.min(1, delta * 3.8));
    g.position.copy(posRef.current);

    if (simState.phase === "trapped_honeypot") {
      g.rotation.y = Math.atan2(6.2 - g.position.x, -2.6 - g.position.z);
    } else {
      g.rotation.y = Math.atan2(0 - g.position.x, 2.8 - g.position.z);
    }

    if (leftLegRef.current && rightLegRef.current) {
      const swing = isMoving ? Math.sin(t * 15) * 0.6 : 0;
      leftLegRef.current.rotation.x = swing;
      rightLegRef.current.rotation.x = -swing;
    }

    if (leftArmRef.current && rightArmRef.current) {
      leftArmRef.current.rotation.x = -0.95 + Math.sin(t * 18) * 0.25;
      rightArmRef.current.rotation.x = -0.95 + Math.cos(t * 18) * 0.25;
    }
  });

  const isBanned = simState.phase === "banned_ejected";

  return (
    <group ref={groupRef}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]}>
        <ringGeometry args={[0.42, 0.58, 28]} />
        <meshBasicMaterial color="#EF4444" transparent opacity={0.65} />
      </mesh>

      <mesh ref={leftLegRef} position={[-0.14, 0.3, 0]} castShadow>
        <capsuleGeometry args={[0.09, 0.28, 6, 12]} />
        <meshStandardMaterial color="#0F172A" roughness={0.6} />
      </mesh>
      <mesh ref={rightLegRef} position={[0.14, 0.3, 0]} castShadow>
        <capsuleGeometry args={[0.09, 0.28, 6, 12]} />
        <meshStandardMaterial color="#0F172A" roughness={0.6} />
      </mesh>

      <mesh position={[0, 0.82, 0]} castShadow>
        <boxGeometry args={[0.48, 0.58, 0.32]} />
        <meshStandardMaterial color="#1E293B" roughness={0.55} />
      </mesh>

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

      <mesh ref={leftArmRef} position={[-0.3, 0.9, 0.15]} castShadow>
        <capsuleGeometry args={[0.07, 0.28, 6, 12]} />
        <meshStandardMaterial color="#1E293B" roughness={0.5} />
      </mesh>
      <mesh ref={rightArmRef} position={[0.3, 0.9, 0.15]} castShadow>
        <capsuleGeometry args={[0.07, 0.28, 6, 12]} />
        <meshStandardMaterial color="#1E293B" roughness={0.5} />
      </mesh>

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

      <Html position={[0, 1.9, 0]} center distanceFactor={20}>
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
            : "👾 Hacker đang tấn công"}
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
    const isMoving = dist > 0.16;

    posRef.current.lerp(target, Math.min(1, delta * 3.0));
    g.position.copy(posRef.current);
    if (simState.phase === "chatting_safe") {
      g.position.y = Math.sin(t * 4) * 0.04;
      g.rotation.y = Math.atan2(-5.8 - g.position.x, -2.2 - g.position.z);
    } else {
      g.rotation.y = Math.atan2(0 - g.position.x, 2.8 - g.position.z);
    }

    if (leftLegRef.current && rightLegRef.current) {
      const swing = isMoving ? Math.sin(t * 11) * 0.5 : 0;
      leftLegRef.current.rotation.x = swing;
      rightLegRef.current.rotation.x = -swing;
    }
  });

  return (
    <group ref={groupRef}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]}>
        <ringGeometry args={[0.42, 0.56, 28]} />
        <meshBasicMaterial color="#10B981" transparent opacity={0.6} />
      </mesh>

      <mesh ref={leftLegRef} position={[-0.14, 0.3, 0]} castShadow>
        <capsuleGeometry args={[0.09, 0.28, 6, 12]} />
        <meshStandardMaterial color="#1E3A8A" roughness={0.5} />
      </mesh>
      <mesh ref={rightLegRef} position={[0.14, 0.3, 0]} castShadow>
        <capsuleGeometry args={[0.09, 0.28, 6, 12]} />
        <meshStandardMaterial color="#1E3A8A" roughness={0.5} />
      </mesh>

      <mesh position={[0, 0.82, 0]} castShadow>
        <boxGeometry args={[0.46, 0.56, 0.3]} />
        <meshStandardMaterial color="#3B82F6" roughness={0.35} />
      </mesh>

      <mesh position={[0, 1.32, 0]} castShadow>
        <sphereGeometry args={[0.23, 18, 18]} />
        <meshStandardMaterial color="#FDE68A" roughness={0.4} />
      </mesh>

      <mesh position={[0, 0.92, 0.36]} rotation={[-0.4, 0, 0]} castShadow>
        <boxGeometry args={[0.32, 0.24, 0.03]} />
        <meshStandardMaterial
          color="#FFFFFF"
          emissive="#38BDF8"
          emissiveIntensity={0.8}
        />
      </mesh>

      <Html position={[0, 1.85, 0]} center distanceFactor={20}>
        <div className="px-2.5 py-0.5 rounded-full bg-emerald-600 text-white text-[10px] font-bold whitespace-nowrap shadow">
          👤 Khách hàng thật
        </div>
      </Html>
    </group>
  );
}
