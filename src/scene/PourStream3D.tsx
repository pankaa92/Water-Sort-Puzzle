import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { getLiquidColor } from '../engine/colors';
import { ColorId } from '../engine/types';

export interface ActiveStreamState {
  visible: boolean;
  colorId: ColorId;
  start: THREE.Vector3;
  end: THREE.Vector3;
  progress: number; // 0 -> 1 growing down from spout, 1 -> 2 retracting tail down into tube
  thickness: number;
}

interface PourStream3DProps {
  streamRef: React.MutableRefObject<ActiveStreamState>;
}

export const PourStream3D: React.FC<PourStream3DProps> = ({ streamRef }) => {
  const meshRef = useRef<THREE.Mesh>(null);
  const dropletGroupRef = useRef<THREE.Group>(null);
  const materialRef = useRef<THREE.MeshPhysicalMaterial>(null);

  const dropletMaterial = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        color: '#FFE966',
        emissive: '#8F6A00',
        emissiveIntensity: 0.45,
        roughness: 0.05,
        clearcoat: 1,
      }),
    []
  );

  React.useEffect(() => {
    return () => {
      dropletMaterial.dispose();
    };
  }, [dropletMaterial]);

  const curvePts = useMemo(() => {
    return Array.from({ length: 12 }, () => new THREE.Vector3());
  }, []);

  const droplets = useMemo(() => {
    return Array.from({ length: 6 }, (_, i) => ({
      phase: (i / 6) * Math.PI * 2,
      radiusOffset: 0.06 + (i % 3) * 0.04,
      speed: 6 + i * 1.1,
    }));
  }, []);

  useFrame((state) => {
    const s = streamRef.current;
    const mesh = meshRef.current;
    const dropGrp = dropletGroupRef.current;
    if (!mesh || !materialRef.current) return;

    if (!s.visible || s.progress <= 0.001 || s.progress >= 1.999) {
      mesh.visible = false;
      if (dropGrp) dropGrp.visible = false;
      return;
    }

    mesh.visible = true;
    const def = getLiquidColor(s.colorId);
    materialRef.current.color.set(def.hex);
    materialRef.current.emissive.set(def.emissiveHex);
    dropletMaterial.color.set(def.topHex);
    dropletMaterial.emissive.set(def.emissiveHex);

    // Compute trimmed t range based on progress:
    // 0..1 -> head travels 0..1 (tail at 0)
    // 1..2 -> tail travels 0..1 (head at 1)
    const tStart = s.progress <= 1 ? 0 : Math.min(0.95, s.progress - 1);
    const tEnd = s.progress <= 1 ? Math.max(0.05, s.progress) : 1;

    const sx = s.start.x;
    const sy = s.start.y;
    const sz = s.start.z;
    const ex = s.end.x;
    const ey = s.end.y;
    const ez = s.end.z;

    for (let i = 0; i < curvePts.length; i++) {
      const frac = i / (curvePts.length - 1);
      const t = tStart + (tEnd - tStart) * frac;
      // Parabolic gravity arc from spout to destination center
      const x = THREE.MathUtils.lerp(sx, ex, Math.pow(t, 0.72));
      const y = THREE.MathUtils.lerp(sy, ey, Math.pow(t, 1.55));
      const z = THREE.MathUtils.lerp(sz, ez, t);
      curvePts[i].set(x, y, z);
    }

    const curve = new THREE.CatmullRomCurve3(curvePts);
    const newGeo = new THREE.TubeGeometry(curve, 16, s.thickness, 10, false);
    mesh.geometry.dispose();
    mesh.geometry = newGeo;

    // Animate splash droplets near impact point when stream hits destination
    if (dropGrp) {
      const hitting = s.progress > 0.45 && s.progress < 1.55;
      dropGrp.visible = hitting;
      if (hitting) {
        dropGrp.position.set(ex, ey + 0.04, ez);
        const time = state.clock.elapsedTime;
        dropGrp.children.forEach((child, idx) => {
          const d = droplets[idx];
          const cyc = ((time * d.speed + d.phase) % (Math.PI * 2)) / (Math.PI * 2);
          const angle = d.phase + idx * 1.1;
          const r = d.radiusOffset + cyc * 0.16;
          child.position.set(
            Math.cos(angle) * r,
            Math.sin(cyc * Math.PI) * 0.22,
            Math.sin(angle) * r
          );
          const sc = (1 - cyc) * 0.045;
          child.scale.setScalar(Math.max(0.005, sc));
        });
      }
    }
  });

  return (
    <group>
      <mesh ref={meshRef} visible={false} renderOrder={8}>
        <bufferGeometry />
        <meshPhysicalMaterial
          ref={materialRef}
          color="#38BDF8"
          emissive="#0369A1"
          emissiveIntensity={0.4}
          roughness={0.08}
          metalness={0.02}
          clearcoat={1.0}
          transparent
          opacity={0.92}
        />
      </mesh>

      <group ref={dropletGroupRef} visible={false}>
        {droplets.map((_, idx) => (
          <mesh key={idx} renderOrder={9} material={dropletMaterial}>
            <sphereGeometry args={[1, 8, 8]} />
          </mesh>
        ))}
      </group>
    </group>
  );
};
