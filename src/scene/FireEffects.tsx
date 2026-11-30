import { useFrame, useThree } from "@react-three/fiber/native";
import { useCallback, useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import type { HitQuality, PieceKind } from "../engine/index";
import { t } from "../app/tokens";
import { playSfx } from "../app/sfx";
import type { FireEventQueue, FireVisualEvent } from "./FireEventQueue";
import { pieceWorldPosition } from "./firePositions";
import type { BattlefieldResources } from "./resources";

const PROJECTILE_POOL_SIZE = 4;
const PARTICLE_POOL_SIZE = 192;
const PARTICLES_PER_PIECE = 32;
// 保護罩 is the emotional core moment (spec): shields burst with extra debris
// while the fixed 192-slot pool keeps the hard particle budget intact.
const SHIELD_PARTICLES_PER_PIECE = 48;
const PROJECTILE_DURATION = 0.58;
const PARTICLE_LIFETIME = 0.85;
// Juice pass (ticket 10), presentation only — no engine or damage changes:
// hit-stop freezes the world for a beat on impact, tuned per hit quality.
const HIT_STOP_SECONDS: Record<Exclude<HitQuality, "miss">, number> = {
  hit: 0.06,
  centerHit: 0.09,
};
// Camera shake per hit quality: harder center hits shake longer and stronger.
const SHAKE_SECONDS: Record<HitQuality, number> = {
  miss: 0.1,
  hit: 0.34,
  centerHit: 0.5,
};
const SHAKE_STRENGTH: Record<HitQuality, number> = {
  miss: 0.18,
  hit: 0.34,
  centerHit: 0.48,
};

interface Projectile {
  active: boolean;
  elapsed: number;
  startX: number;
  startY: number;
  startZ: number;
  endX: number;
  endY: number;
  endZ: number;
}

interface Particle {
  active: boolean;
  age: number;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  spin: number;
}

interface PendingImpact {
  x: number;
  y: number;
  z: number;
  kind: PieceKind;
}

function kindFromId(pieceId: string): PieceKind {
  if (pieceId.includes("-shield-")) return "shield";
  if (pieceId.includes("-flag-")) return "flag";
  if (pieceId.includes("-character-")) return "character";
  if (pieceId.includes("-warplane-")) return "warplane";
  return "cannon";
}

function isPieceKind(kind: string): kind is PieceKind {
  return kind === "shield" || kind === "flag" || kind === "character" || kind === "cannon" || kind === "warplane";
}

function debrisColor(kind: PieceKind): string {
  switch (kind) {
    case "shield": return t.color.shield;
    case "flag": return t.color.flag1;
    case "character": return t.color.text;
    case "cannon": return t.color.metal;
    case "warplane": return t.color.plane;
  }
}

export function FireEffects({ queue, resources }: {
  queue: FireEventQueue;
  resources: BattlefieldResources;
}) {
  const camera = useThree((state) => state.camera);
  const instanced = useRef<THREE.InstancedMesh>(null);
  const projectileMeshes = useRef<Array<THREE.Mesh | null>>([]);
  const cameraBase = useMemo(() => camera.position.clone(), [camera]);
  const cameraTarget = useMemo(() => new THREE.Vector3(0, 0, 0), []);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const color = useMemo(() => new THREE.Color(), []);
  const projectiles = useMemo<Projectile[]>(() => Array.from({ length: PROJECTILE_POOL_SIZE }, () => ({
    active: false, elapsed: 0, startX: 0, startY: 0, startZ: 0, endX: 0, endY: 0, endZ: 0,
  })), []);
  const particles = useMemo<Particle[]>(() => Array.from({ length: PARTICLE_POOL_SIZE }, () => ({
    active: false, age: 0, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, spin: 0,
  })), []);
  const impacts = useMemo<PendingImpact[]>(() => Array.from({ length: 16 }, () => ({
    x: 0, y: 0, z: 0, kind: "shield",
  })), []);
  const impactCount = useRef(0);
  const shotQuality = useRef<HitQuality>("miss");
  const shakeRemaining = useRef(0);
  const shakeElapsed = useRef(0);
  const hitStopRemaining = useRef(0);
  const shakeQuality = useRef<HitQuality>("miss");
  const randomState = useRef(0x51f15e);
  const perf = useRef({ time: 0, frames: 0, worstDelta: 0 });

  const random = useCallback(() => {
    randomState.current = (randomState.current * 1664525 + 1013904223) >>> 0;
    return randomState.current / 0x100000000;
  }, []);

  const spawnBurst = useCallback((impact: PendingImpact) => {
    let spawned = 0;
    color.set(debrisColor(impact.kind));
    const budget = impact.kind === "shield" ? SHIELD_PARTICLES_PER_PIECE : PARTICLES_PER_PIECE;
    for (let index = 0; index < particles.length && spawned < budget; index += 1) {
      const particle = particles[index];
      if (particle === undefined || particle.active) continue;
      const angle = random() * Math.PI * 2;
      const speed = (impact.kind === "shield" ? 2.2 : 1.8) + random() * 2.4;
      particle.active = true;
      particle.age = 0;
      particle.x = impact.x;
      particle.y = impact.y;
      particle.z = impact.z;
      particle.vx = Math.cos(angle) * speed;
      particle.vy = 1.7 + random() * 3.2;
      particle.vz = Math.sin(angle) * speed;
      particle.spin = (random() - 0.5) * 12;
      instanced.current?.setColorAt(index, color);
      spawned += 1;
    }
    if (instanced.current?.instanceColor) instanced.current.instanceColor.needsUpdate = true;
  }, [color, particles, random]);

  const finishShot = useCallback(() => {
    for (let index = 0; index < impactCount.current; index += 1) {
      const impact = impacts[index];
      if (impact !== undefined) spawnBurst(impact);
    }
    impactCount.current = 0;
    const quality = shotQuality.current;
    // Shatter sound lands with the visual burst; a miss hits nothing.
    if (quality !== "miss") {
      playSfx("shatter");
      hitStopRemaining.current = HIT_STOP_SECONDS[quality];
    }
    shakeQuality.current = quality;
    shakeRemaining.current = SHAKE_SECONDS[quality];
    shakeElapsed.current = 0;
  }, [impacts, spawnBurst]);

  const consumeEvent = useCallback((event: FireVisualEvent) => {
    if (event.type === "fireStarted") {
      // The cannon cue plays centrally from the engine event subscription
      // (src/app/BattlefieldApp.tsx); playing it here too double-fires it.
      const projectile = projectiles.find((candidate) => !candidate.active);
      if (projectile === undefined) return;
      const start = pieceWorldPosition(event.weaponId, event.weaponId.includes("warplane") ? "warplane" : "cannon");
      const end = pieceWorldPosition(event.targetId, kindFromId(event.targetId));
      projectile.active = true;
      projectile.elapsed = 0;
      projectile.startX = start.x;
      projectile.startY = start.y;
      projectile.startZ = start.z;
      projectile.endX = end.x;
      projectile.endY = end.y;
      projectile.endZ = end.z;
      shotQuality.current = "miss";
      impactCount.current = 0;
    } else if (event.type === "shotResolved") {
      shotQuality.current = event.quality;
    } else if (impactCount.current < impacts.length && isPieceKind(event.kind)) {
      const position = pieceWorldPosition(event.pieceId, event.kind);
      const impact = impacts[impactCount.current];
      if (impact !== undefined) {
        impact.x = position.x;
        impact.y = position.y;
        impact.z = position.z;
        impact.kind = event.kind;
        impactCount.current += 1;
      }
    }
  }, [impacts, projectiles]);

  useEffect(() => {
    const mesh = instanced.current;
    if (mesh === null) return;
    dummy.scale.setScalar(0);
    dummy.updateMatrix();
    for (let index = 0; index < PARTICLE_POOL_SIZE; index += 1) mesh.setMatrixAt(index, dummy.matrix);
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.instanceMatrix.needsUpdate = true;
  }, [dummy]);

  useFrame((state, delta) => {
    queue.drain(consumeEvent);
    const step = Math.min(delta, 0.05);
    let activeEffects = shakeRemaining.current > 0;

    if (hitStopRemaining.current > 0) {
      // Hit-stop: freeze projectiles, debris, and shake for a beat after the
      // impact. Perf sampling keeps running so the overlay stays honest.
      hitStopRemaining.current = Math.max(0, hitStopRemaining.current - delta);
      activeEffects = true;
    } else {
      for (let index = 0; index < projectiles.length; index += 1) {
        const projectile = projectiles[index];
        const mesh = projectileMeshes.current[index];
        if (projectile === undefined || mesh == null) continue;
        mesh.visible = projectile.active;
        if (!projectile.active) continue;
        activeEffects = true;
        projectile.elapsed += step;
        const progress = Math.min(1, projectile.elapsed / PROJECTILE_DURATION);
        mesh.position.set(
          projectile.startX + (projectile.endX - projectile.startX) * progress,
          projectile.startY + (projectile.endY - projectile.startY) * progress + Math.sin(progress * Math.PI) * 2.2,
          projectile.startZ + (projectile.endZ - projectile.startZ) * progress,
        );
        mesh.rotation.x += step * 9;
        mesh.rotation.z += step * 7;
        if (progress >= 1) {
          projectile.active = false;
          mesh.visible = false;
          finishShot();
        }
      }

      const mesh = instanced.current;
      if (mesh !== null) {
        for (let index = 0; index < particles.length; index += 1) {
          const particle = particles[index];
          if (particle === undefined) continue;
          if (particle.active) {
            activeEffects = true;
            particle.age += step;
            if (particle.age >= PARTICLE_LIFETIME) particle.active = false;
          }
          if (particle.active) {
            particle.vy -= 8.5 * step;
            particle.x += particle.vx * step;
            particle.y += particle.vy * step;
            particle.z += particle.vz * step;
            const scale = 0.16 * (1 - particle.age / PARTICLE_LIFETIME);
            dummy.position.set(particle.x, particle.y, particle.z);
            dummy.rotation.set(particle.age * particle.spin, particle.age * particle.spin * 0.7, 0);
            dummy.scale.set(scale, scale * 0.75, scale * 1.2);
          } else {
            dummy.position.set(0, -20, 0);
            dummy.scale.setScalar(0);
          }
          dummy.updateMatrix();
          mesh.setMatrixAt(index, dummy.matrix);
        }
        mesh.instanceMatrix.needsUpdate = true;
      }

      if (shakeRemaining.current > 0) {
        shakeRemaining.current = Math.max(0, shakeRemaining.current - step);
        shakeElapsed.current += step;
        const strength = shakeRemaining.current * SHAKE_STRENGTH[shakeQuality.current];
        camera.position.set(
          cameraBase.x + Math.sin(shakeElapsed.current * 83) * strength,
          cameraBase.y + Math.cos(shakeElapsed.current * 71) * strength,
          cameraBase.z + Math.sin(shakeElapsed.current * 59) * strength * 0.5,
        );
        camera.lookAt(cameraTarget);
      } else if (camera.position.x !== cameraBase.x || camera.position.y !== cameraBase.y || camera.position.z !== cameraBase.z) {
        camera.position.copy(cameraBase);
        camera.lookAt(cameraTarget);
      }
    }

    if (__DEV__) {
      perf.current.time += delta;
      perf.current.frames += 1;
      perf.current.worstDelta = Math.max(perf.current.worstDelta, delta);
      if (perf.current.time >= 1) {
        if (activeEffects) {
          console.log(`[FirePerf] fps=${(perf.current.frames / perf.current.time).toFixed(1)} worstMs=${(perf.current.worstDelta * 1000).toFixed(1)} particles<=192 projectiles<=4`);
        }
        perf.current.time = 0;
        perf.current.frames = 0;
        perf.current.worstDelta = 0;
      }
    }
  });

  return (
    <>
      {projectiles.map((_, index) => (
        <mesh
          key={index}
          ref={(mesh) => { projectileMeshes.current[index] = mesh; }}
          geometry={resources.geometry.sphere}
          material={resources.material.projectile}
          scale={0.14}
          visible={false}
        />
      ))}
      <instancedMesh
        ref={instanced}
        args={[resources.geometry.box, resources.material.debris, PARTICLE_POOL_SIZE]}
        frustumCulled={false}
      />
    </>
  );
}
