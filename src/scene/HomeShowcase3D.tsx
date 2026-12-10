import React, { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Sparkles } from '@react-three/drei';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import * as THREE from 'three';
import { getLiquidColor } from '../engine/colors';
import { ThemePalette } from '../engine/themes';
import { Tube } from '../engine/types';
import { BackdropAura3D } from './BackdropAura3D';
import { GlassTube3D } from './GlassTube3D';
import { detectWebGLCapabilities } from './webglSupport';

// Matches the vibrant Red, Yellow, Green, Blue palette and composition in the reference visual
const SHOWCASE_TUBES: Tube[] = [
  [1, 2, 0],
  [1, 3, 2],
  [3, 0],
  [],
];

const ShowcaseEnv: React.FC<{ bgColor: string }> = ({ bgColor }) => {
  const { gl, scene } = useThree();

  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    return () => {
      scene.environment = null;
      envTex.dispose();
      pmrem.dispose();
    };
  }, [gl, scene]);

  useEffect(() => {
    scene.background = new THREE.Color(bgColor);
  }, [scene, bgColor]);

  return null;
};

const ShowcaseCluster: React.FC<{
  theme: ThemePalette;
  isSoftwareGl: boolean;
  reducedMotion: boolean;
}> = ({ theme, isSoftwareGl, reducedMotion }) => {
  const clusterRef = useRef<THREE.Group>(null);
  const animOverridesRef = useRef({});
  const groupRefs = useRef<Record<number, THREE.Group | null>>({});

  useFrame((state) => {
    if (!clusterRef.current || reducedMotion) return;
    const t = state.clock.elapsedTime;
    clusterRef.current.rotation.y = Math.sin(t * 0.45) * 0.2;
    clusterRef.current.position.y = Math.sin(t * 0.9) * 0.07 - 1.15;
  });

  const positions: [number, number, number][] = [
    [-2.05, 0.08, -0.15],
    [-0.68, -0.04, 0.22],
    [0.68, 0.04, 0.22],
    [2.05, -0.06, -0.15],
  ];

  return (
    <group ref={clusterRef} position={[0, -1.15, 0]}>
      {SHOWCASE_TUBES.map((tube, idx) => (
        <GlassTube3D
          key={idx}
          index={idx}
          tube={tube}
          basePosition={positions[idx]}
          isSelected={idx === 1}
          isValidDest={idx === 3}
          isHovered={false}
          hintRole={null}
          shakeToken={0}
          isSoftwareGl={isSoftwareGl}
          showSymbols={false}
          reducedMotion={reducedMotion}
          accentColor={theme.accentPrimary}
          secondaryAccentColor={theme.accentSecondary}
          glassEdgeColor={theme.glassEdgeColor}
          glassRimHighlight={theme.glassRimHighlight}
          glassInteriorTint={theme.glassInteriorTint}
          onSelect={() => {}}
          onHover={() => {}}
          registerGroupRef={(i, grp) => {
            groupRefs.current[i] = grp;
          }}
          animOverridesRef={animOverridesRef}
        />
      ))}
    </group>
  );
};

export const HomeShowcase3D: React.FC<{
  theme: ThemePalette;
  reducedMotion: boolean;
}> = ({ theme, reducedMotion }) => {
  const webgl = useMemo(() => detectWebGLCapabilities(), []);

  if (!webgl.available) {
    return (
      <div className="flex h-full w-full items-center justify-center gap-4 py-8">
        {SHOWCASE_TUBES.map((tube, idx) => (
          <div
            key={idx}
            className="flex h-36 w-10 flex-col-reverse overflow-hidden rounded-b-full rounded-t-lg border-2 p-1 shadow-xl sm:h-40 sm:w-11"
            style={{
              borderColor: theme.glassEdgeColor,
              backgroundColor: `${theme.glassInteriorTint}33`,
            }}
          >
            {tube.map((c, u) => (
              <div
                key={u}
                className="h-1/4 w-full first:rounded-b-full"
                style={{ backgroundColor: getLiquidColor(c).hex }}
              />
            ))}
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="h-full w-full">
      <Canvas
        dpr={webgl.isSoftwareGl ? 1 : [1, 2]}
        camera={{ position: [0, 1.3, 6.8], fov: 36 }}
        gl={{
          antialias: !webgl.isSoftwareGl,
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.18,
        }}
      >
        <ShowcaseEnv bgColor={theme.sceneBg} />
        <hemisphereLight args={['#E9DDFF', theme.bgPrimary, 0.92]} />
        <directionalLight position={[5, 9, 6]} intensity={1.75} color="#FFFDF8" />
        <directionalLight position={[-6, 4, 4]} intensity={0.85} color={theme.accentSecondary} />
        <directionalLight position={[0, 7, -7]} intensity={1.15} color={theme.rimLightColor} />
        <pointLight
          position={[0, -1.2, 4.5]}
          intensity={0.55}
          distance={16}
          decay={1.4}
          color={theme.rimLightColor}
        />
        <BackdropAura3D
          centerColor={theme.auraCenterColor}
          midColor={theme.auraMidColor}
          bgColor={theme.sceneBg}
          floorY={-1.55}
        />
        {!reducedMotion && (
          <Sparkles
            count={webgl.isSoftwareGl ? 12 : 24}
            scale={[7, 4, 4]}
            size={2.1}
            speed={0.28}
            opacity={0.4}
            color={theme.glassEdgeColor}
          />
        )}
        <ShowcaseCluster
          theme={theme}
          isSoftwareGl={webgl.isSoftwareGl}
          reducedMotion={reducedMotion}
        />
      </Canvas>
    </div>
  );
};
