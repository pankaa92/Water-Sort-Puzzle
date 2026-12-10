import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Sparkles } from '@react-three/drei';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import gsap from 'gsap';
import * as THREE from 'three';
import { ThemePalette } from '../engine/themes';
import { Move, Tube } from '../engine/types';
import { canPour } from '../engine/validation';
import {
  GlassTube3D,
  LIQUID_BASE_Y,
  TUBE_HEIGHT,
  TubeAnimOverride,
  UNIT_HEIGHT,
} from './GlassTube3D';
import { ActiveStreamState, PourStream3D } from './PourStream3D';
import { computeTubeBoardLayout } from './tubeLayout';
import { detectWebGLCapabilities } from './webglSupport';
import { Fallback2DBoard } from './Fallback2DBoard';
import { BackdropAura3D } from './BackdropAura3D';

export interface PourAnimationRequest {
  id: number;
  from: number;
  to: number;
  amount: number;
  color: number;
}

interface WaterSortSceneProps {
  tubes: Tube[];
  selectedTube: number | null;
  hintMove: Move | null;
  invalidShake: { tubeIndex: number; token: number } | null;
  pendingPour: PourAnimationRequest | null;
  theme: ThemePalette;
  showSymbols: boolean;
  reducedMotion: boolean;
  isPaused: boolean;
  isWon: boolean;
  onSelectTube: (index: number) => void;
  onPourAnimationComplete: (request: PourAnimationRequest) => void;
}

const StudioEnvironment: React.FC<{ bgColor: string; fogColor: string }> = ({
  bgColor,
  fogColor,
}) => {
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
    scene.fog = new THREE.FogExp2(fogColor, 0.02);
  }, [scene, bgColor, fogColor]);

  return null;
};

const CameraRig: React.FC<{
  position: [number, number, number];
  target: [number, number, number];
  fov: number;
}> = ({ position, target, fov }) => {
  const { camera } = useThree();
  const targetVec = useMemo(() => new THREE.Vector3(), []);

  useFrame((_, delta) => {
    const persp = camera as THREE.PerspectiveCamera;
    persp.position.x = THREE.MathUtils.damp(persp.position.x, position[0], 6, delta);
    persp.position.y = THREE.MathUtils.damp(persp.position.y, position[1], 6, delta);
    persp.position.z = THREE.MathUtils.damp(persp.position.z, position[2], 6, delta);
    if (Math.abs(persp.fov - fov) > 0.05) {
      persp.fov = THREE.MathUtils.damp(persp.fov, fov, 6, delta);
      persp.updateProjectionMatrix();
    }
    targetVec.set(target[0], target[1], target[2]);
    persp.lookAt(targetVec);
  });

  return null;
};

interface InnerSceneProps extends WaterSortSceneProps {
  isSoftwareGl: boolean;
  viewport: { width: number; height: number };
}

const InnerBoardScene: React.FC<InnerSceneProps> = ({
  tubes,
  selectedTube,
  hintMove,
  invalidShake,
  pendingPour,
  theme,
  showSymbols,
  reducedMotion,
  isWon,
  isSoftwareGl,
  viewport,
  onSelectTube,
  onPourAnimationComplete,
}) => {
  const [hoveredTube, setHoveredTube] = useState<number | null>(null);
  const tubeGroupRefs = useRef<Record<number, THREE.Group | null>>({});
  const animOverridesRef = useRef<Record<number, TubeAnimOverride>>({});
  const activeTimelineRef = useRef<gsap.core.Timeline | null>(null);
  const completedPourIdRef = useRef<number>(-1);

  const streamRef = useRef<ActiveStreamState>({
    visible: false,
    colorId: 0,
    start: new THREE.Vector3(),
    end: new THREE.Vector3(),
    progress: 0,
    thickness: 0.065,
  });

  const layout = useMemo(
    () => computeTubeBoardLayout(tubes.length, viewport.width, viewport.height),
    [tubes.length, viewport.width, viewport.height]
  );

  const registerGroupRef = (index: number, group: THREE.Group | null) => {
    tubeGroupRefs.current[index] = group;
  };

  // GSAP Pouring Timeline
  useEffect(() => {
    if (!pendingPour) return;
    if (completedPourIdRef.current === pendingPour.id) return;

    if (activeTimelineRef.current) {
      activeTimelineRef.current.kill();
      activeTimelineRef.current = null;
    }

    const { from, to, amount, color } = pendingPour;
    const srcGroup = tubeGroupRefs.current[from];
    const srcPos = layout.positions[from];
    const destPos = layout.positions[to];

    if (!srcGroup || !srcPos || !destPos) {
      completedPourIdRef.current = pendingPour.id;
      onPourAnimationComplete(pendingPour);
      return;
    }

    if (reducedMotion) {
      completedPourIdRef.current = pendingPour.id;
      const timer = window.setTimeout(() => {
        onPourAnimationComplete(pendingPour);
      }, 150);
      return () => window.clearTimeout(timer);
    }

    const destLenBefore = tubes[to]?.length ?? 0;

    const fromLeft = srcPos[0] <= destPos[0];
    const tiltAngle = fromLeft ? -1.16 : 1.16;
    const pourX = fromLeft ? destPos[0] - 2.36 : destPos[0] + 2.36;
    const pourY = destPos[1] + 1.92;
    const pourZ = destPos[2] + 0.15;

    const proxy = {
      x: srcGroup.position.x,
      y: srcGroup.position.y,
      z: srcGroup.position.z,
      rotZ: srcGroup.rotation.z,
      drainCount: 0,
      fillCount: 0,
      streamProgress: 0,
      splashIntensity: 0,
    };

    animOverridesRef.current[from] = {
      drainCount: 0,
      fillCount: 0,
      incomingColor: null,
      splashIntensity: 0,
    };
    animOverridesRef.current[to] = {
      drainCount: 0,
      fillCount: 0,
      incomingColor: color,
      splashIntensity: 0,
    };

    const syncTransforms = () => {
      srcGroup.position.set(proxy.x, proxy.y, proxy.z);
      srcGroup.rotation.z = proxy.rotZ;

      animOverridesRef.current[from].drainCount = proxy.drainCount;
      animOverridesRef.current[to].fillCount = proxy.fillCount;
      animOverridesRef.current[to].splashIntensity = proxy.splashIntensity;

      const spoutX = proxy.x - TUBE_HEIGHT * Math.sin(proxy.rotZ);
      const spoutY = proxy.y + TUBE_HEIGHT * Math.cos(proxy.rotZ);
      const spoutZ = proxy.z;

      const targetSurfaceY =
        destPos[1] + LIQUID_BASE_Y + (destLenBefore + proxy.fillCount) * UNIT_HEIGHT;

      streamRef.current.start.set(spoutX, spoutY, spoutZ);
      streamRef.current.end.set(destPos[0], targetSurfaceY, destPos[2]);
      streamRef.current.colorId = color;
      streamRef.current.progress = proxy.streamProgress;
      streamRef.current.visible = proxy.streamProgress > 0.001 && proxy.streamProgress < 1.999;
      streamRef.current.thickness = 0.055 + amount * 0.008;
    };

    const pourDuration = 0.28 + amount * 0.11;

    const tl = gsap.timeline({
      onUpdate: syncTransforms,
      onComplete: () => {
        delete animOverridesRef.current[from];
        delete animOverridesRef.current[to];
        streamRef.current.visible = false;
        completedPourIdRef.current = pendingPour.id;
        activeTimelineRef.current = null;
        onPourAnimationComplete(pendingPour);
      },
    });

    activeTimelineRef.current = tl;

    tl.to(proxy, {
      x: pourX,
      y: pourY,
      z: pourZ,
      rotZ: tiltAngle * 0.45,
      duration: 0.28,
      ease: 'power2.out',
    });

    tl.to(proxy, {
      rotZ: tiltAngle,
      streamProgress: 1,
      duration: 0.16,
      ease: 'power1.inOut',
    });

    tl.to(proxy, {
      drainCount: amount,
      fillCount: amount,
      splashIntensity: 1,
      duration: pourDuration,
      ease: 'power1.inOut',
    });

    tl.to(proxy, {
      streamProgress: 2,
      splashIntensity: 0,
      rotZ: tiltAngle * 0.25,
      duration: 0.16,
      ease: 'power1.in',
    });

    tl.to(proxy, {
      x: srcPos[0],
      y: srcPos[1],
      z: srcPos[2],
      rotZ: 0,
      duration: 0.26,
      ease: 'power2.inOut',
    });

    return () => {
      if (activeTimelineRef.current) {
        activeTimelineRef.current.kill();
        activeTimelineRef.current = null;
      }
      delete animOverridesRef.current[from];
      delete animOverridesRef.current[to];
      streamRef.current.visible = false;
    };
  }, [pendingPour, layout.positions, tubes, reducedMotion, onPourAnimationComplete]);

  return (
    <>
      <StudioEnvironment bgColor={theme.sceneBg} fogColor={theme.fogColor} />
      <CameraRig
        position={layout.cameraPosition}
        target={layout.cameraTarget}
        fov={layout.fov}
      />

      {/* Soft Studio Lighting + Violet-Cyan Rim Highlights */}
      <hemisphereLight args={['#E9DDFF', theme.bgPrimary, 0.92]} />
      <directionalLight
        position={[6, 12, 8]}
        intensity={1.75}
        color="#FFFDF8"
        castShadow={!isSoftwareGl}
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-bias={-0.0004}
      />
      <directionalLight position={[-7, 6, 5]} intensity={0.85} color={theme.accentSecondary} />
      <directionalLight position={[0, 8, -9]} intensity={1.2} color={theme.rimLightColor} />
      <pointLight
        position={[0, -1.5, 5]}
        intensity={0.6}
        distance={22}
        decay={1.4}
        color={theme.rimLightColor}
      />

      {/* Radiant Studio Backdrop Aura & Reflective Stage */}
      <BackdropAura3D
        centerColor={theme.auraCenterColor}
        midColor={theme.auraMidColor}
        bgColor={theme.sceneBg}
        floorY={-3.48}
      />

      {/* Glossy Reflective Stage Pedestal Floor */}
      <mesh position={[0, -3.5, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <circleGeometry args={[28, 48]} />
        <meshStandardMaterial
          color={theme.floorColor}
          roughness={0.22}
          metalness={0.35}
        />
      </mesh>

      {/* Soft Bokeh Sparkles */}
      {!reducedMotion && (
        <Sparkles
          count={isSoftwareGl ? 14 : isWon ? 52 : 28}
          scale={[14, 8, 6]}
          size={isWon ? 3.0 : 2.1}
          speed={isWon ? 1.1 : 0.25}
          opacity={isWon ? 0.78 : 0.36}
          color={isWon ? '#34D399' : theme.glassEdgeColor}
        />
      )}

      {/* 3D Glass Tubes */}
      {tubes.map((tube, idx) => {
        const hintRole =
          hintMove?.from === idx ? 'source' : hintMove?.to === idx ? 'dest' : null;
        const isValidDest =
          selectedTube !== null &&
          selectedTube !== idx &&
          pendingPour === null &&
          canPour(tubes, selectedTube, idx);
        const shakeToken =
          invalidShake && invalidShake.tubeIndex === idx ? invalidShake.token : 0;

        return (
          <GlassTube3D
            key={`tube-${idx}`}
            index={idx}
            tube={tube}
            basePosition={layout.positions[idx] ?? [0, 0, 0]}
            isSelected={selectedTube === idx}
            isValidDest={isValidDest}
            isHovered={hoveredTube === idx}
            hintRole={hintRole}
            shakeToken={shakeToken}
            isSoftwareGl={isSoftwareGl}
            showSymbols={showSymbols}
            reducedMotion={reducedMotion}
            accentColor={theme.accentPrimary}
            secondaryAccentColor={theme.accentSecondary}
            glassEdgeColor={theme.glassEdgeColor}
            glassRimHighlight={theme.glassRimHighlight}
            glassInteriorTint={theme.glassInteriorTint}
            onSelect={onSelectTube}
            onHover={setHoveredTube}
            registerGroupRef={registerGroupRef}
            animOverridesRef={animOverridesRef}
          />
        );
      })}

      {/* 3D Animated Pouring Liquid Stream */}
      <PourStream3D streamRef={streamRef} />
    </>
  );
};

export const WaterSortScene: React.FC<WaterSortSceneProps> = (props) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [viewport, setViewport] = useState({ width: 1200, height: 800 });
  const [contextLost, setContextLost] = useState(false);
  const [isTabHidden, setIsTabHidden] = useState(false);

  const webglInfo = useMemo(() => detectWebGLCapabilities(), []);

  useEffect(() => {
    const updateSize = () => {
      if (containerRef.current) {
        setViewport({
          width: containerRef.current.clientWidth || window.innerWidth,
          height: containerRef.current.clientHeight || window.innerHeight,
        });
      }
    };
    updateSize();
    window.addEventListener('resize', updateSize);
    return () => window.removeEventListener('resize', updateSize);
  }, []);

  useEffect(() => {
    const onVisChange = () => setIsTabHidden(document.hidden);
    document.addEventListener('visibilitychange', onVisChange);
    return () => document.removeEventListener('visibilitychange', onVisChange);
  }, []);

  if (!webglInfo.available || contextLost) {
    return (
      <Fallback2DBoard
        tubes={props.tubes}
        selectedTube={props.selectedTube}
        hintMove={props.hintMove}
        invalidShake={props.invalidShake}
        showSymbols={props.showSymbols}
        accentColor={props.theme.accentPrimary}
        glassEdgeColor={props.theme.glassEdgeColor}
        glassRimHighlight={props.theme.glassRimHighlight}
        onSelectTube={props.onSelectTube}
      />
    );
  }

  return (
    <div ref={containerRef} className="relative h-full w-full select-none">
      <Canvas
        dpr={webglInfo.isSoftwareGl ? 1 : [1, 2]}
        frameloop={props.isPaused || isTabHidden ? 'demand' : 'always'}
        camera={{ position: [0, 2.5, 11], fov: 38, near: 0.1, far: 100 }}
        shadows={!webglInfo.isSoftwareGl}
        gl={{
          antialias: !webglInfo.isSoftwareGl,
          powerPreference: 'high-performance',
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.15,
        }}
        onCreated={({ gl }) => {
          const canvas = gl.domElement;
          canvas.addEventListener('webglcontextlost', (e) => {
            e.preventDefault();
            setContextLost(true);
          });
          canvas.addEventListener('webglcontextrestored', () => {
            setContextLost(false);
          });
        }}
      >
        <InnerBoardScene
          {...props}
          isSoftwareGl={webglInfo.isSoftwareGl}
          viewport={viewport}
        />
      </Canvas>
    </div>
  );
};
