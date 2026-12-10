import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { getLiquidColor } from '../engine/colors';
import { ColorId, Tube } from '../engine/types';
import { isTubeComplete } from '../engine/validation';

export const TUBE_RADIUS = 0.42;
export const TUBE_INNER_RADIUS = 0.366;
export const TUBE_HEIGHT = 2.75;
export const UNIT_HEIGHT = 0.54;
export const LIQUID_BASE_Y = 0.36;

export interface TubeAnimOverride {
  drainCount: number;
  fillCount: number;
  incomingColor: ColorId | null;
  splashIntensity: number;
}

interface GlassTube3DProps {
  index: number;
  tube: Tube;
  basePosition: [number, number, number];
  isSelected: boolean;
  isValidDest: boolean;
  isHovered: boolean;
  hintRole: 'source' | 'dest' | null;
  shakeToken: number;
  isSoftwareGl: boolean;
  showSymbols: boolean;
  reducedMotion: boolean;
  accentColor: string;
  secondaryAccentColor?: string;
  glassEdgeColor?: string;
  glassRimHighlight?: string;
  glassInteriorTint?: string;
  onSelect: (index: number) => void;
  onHover: (index: number | null) => void;
  registerGroupRef: (index: number, group: THREE.Group | null) => void;
  animOverridesRef: React.MutableRefObject<Record<number, TubeAnimOverride>>;
}

// Shared procedural geometries created once for optimal GPU performance
let sharedOuterGlassGeo: THREE.LatheGeometry | null = null;
let sharedInnerGlassGeo: THREE.LatheGeometry | null = null;
let sharedBottomReflectionGeo: THREE.LatheGeometry | null = null;
let sharedBottomCapGeo: THREE.LatheGeometry | null = null;
let sharedUnitCylinderGeo: THREE.CylinderGeometry | null = null;
let sharedMeniscusGeo: THREE.LatheGeometry | null = null;
let sharedLayerSeparatorGeo: THREE.TorusGeometry | null = null;
let sharedLipGeo: THREE.TorusGeometry | null = null;
let sharedInnerLipGeo: THREE.TorusGeometry | null = null;
let sharedHaloGeo: THREE.RingGeometry | null = null;
let sharedBaseReflectionGeo: THREE.RingGeometry | null = null;
let sharedCapGeo: THREE.CylinderGeometry | null = null;
let sharedHitGeo: THREE.CylinderGeometry | null = null;

function getSharedGeometries() {
  if (!sharedOuterGlassGeo) {
    const pts: THREE.Vector2[] = [];
    const r = TUBE_RADIUS;
    const domeSteps = 14;
    for (let i = 0; i <= domeSteps; i++) {
      const theta = (i / domeSteps) * (Math.PI / 2);
      pts.push(new THREE.Vector2(Math.sin(theta) * r, r - Math.cos(theta) * r));
    }
    pts.push(new THREE.Vector2(r, TUBE_HEIGHT - 0.12));
    pts.push(new THREE.Vector2(r + 0.055, TUBE_HEIGHT - 0.03));
    pts.push(new THREE.Vector2(r + 0.06, TUBE_HEIGHT + 0.02));
    pts.push(new THREE.Vector2(r + 0.015, TUBE_HEIGHT + 0.045));
    pts.push(new THREE.Vector2(TUBE_INNER_RADIUS + 0.014, TUBE_HEIGHT + 0.02));
    sharedOuterGlassGeo = new THREE.LatheGeometry(pts, 36);
    sharedOuterGlassGeo.computeVertexNormals();
  }

  if (!sharedInnerGlassGeo) {
    // Subtle inner wall sleeve providing blue-grey interior volume even when empty
    const pts: THREE.Vector2[] = [];
    const ir = TUBE_INNER_RADIUS + 0.014;
    const baseOffset = 0.045;
    const domeSteps = 12;
    for (let i = 0; i <= domeSteps; i++) {
      const theta = (i / domeSteps) * (Math.PI / 2);
      pts.push(
        new THREE.Vector2(Math.sin(theta) * ir, baseOffset + ir - Math.cos(theta) * ir)
      );
    }
    pts.push(new THREE.Vector2(ir, TUBE_HEIGHT - 0.02));
    sharedInnerGlassGeo = new THREE.LatheGeometry(pts, 32);
    sharedInnerGlassGeo.computeVertexNormals();
  }

  if (!sharedBottomReflectionGeo) {
    // Curved rounded-bottom glass caustic/reflection crescent
    const pts: THREE.Vector2[] = [];
    const r = TUBE_RADIUS + 0.004;
    const domeSteps = 10;
    for (let i = 1; i <= domeSteps; i++) {
      const theta = (i / domeSteps) * (Math.PI * 0.44);
      pts.push(new THREE.Vector2(Math.sin(theta) * r, r - Math.cos(theta) * r));
    }
    sharedBottomReflectionGeo = new THREE.LatheGeometry(pts, 32);
    sharedBottomReflectionGeo.computeVertexNormals();
  }

  if (!sharedBottomCapGeo) {
    const pts: THREE.Vector2[] = [];
    const ir = TUBE_INNER_RADIUS;
    const domeSteps = 10;
    const baseOffset = 0.055;
    for (let i = 0; i <= domeSteps; i++) {
      const theta = (i / domeSteps) * (Math.PI / 2);
      pts.push(
        new THREE.Vector2(Math.sin(theta) * ir, baseOffset + ir - Math.cos(theta) * ir)
      );
    }
    pts.push(new THREE.Vector2(ir, LIQUID_BASE_Y + 0.01));
    pts.push(new THREE.Vector2(0, LIQUID_BASE_Y + 0.01));
    sharedBottomCapGeo = new THREE.LatheGeometry(pts, 32);
    sharedBottomCapGeo.computeVertexNormals();
  }

  if (!sharedUnitCylinderGeo) {
    sharedUnitCylinderGeo = new THREE.CylinderGeometry(
      TUBE_INNER_RADIUS,
      TUBE_INNER_RADIUS,
      UNIT_HEIGHT + 0.006,
      32,
      1,
      false
    );
  }

  if (!sharedMeniscusGeo) {
    const pts: THREE.Vector2[] = [];
    const ir = TUBE_INNER_RADIUS;
    for (let i = 0; i <= 10; i++) {
      const t = i / 10;
      const x = t * ir;
      const y = Math.pow(t, 2.2) * 0.036;
      pts.push(new THREE.Vector2(x, y));
    }
    pts.push(new THREE.Vector2(ir, -0.02));
    pts.push(new THREE.Vector2(0, -0.02));
    sharedMeniscusGeo = new THREE.LatheGeometry(pts, 32);
    sharedMeniscusGeo.computeVertexNormals();
  }

  if (!sharedLayerSeparatorGeo) {
    sharedLayerSeparatorGeo = new THREE.TorusGeometry(TUBE_INNER_RADIUS - 0.004, 0.009, 8, 32);
  }

  if (!sharedLipGeo) {
    sharedLipGeo = new THREE.TorusGeometry(TUBE_RADIUS + 0.026, 0.026, 12, 36);
  }

  if (!sharedInnerLipGeo) {
    sharedInnerLipGeo = new THREE.TorusGeometry(TUBE_INNER_RADIUS + 0.016, 0.012, 10, 36);
  }

  if (!sharedHaloGeo) {
    sharedHaloGeo = new THREE.RingGeometry(0.47, 0.63, 36);
  }

  if (!sharedBaseReflectionGeo) {
    sharedBaseReflectionGeo = new THREE.RingGeometry(0.24, 0.45, 32);
  }

  if (!sharedCapGeo) {
    sharedCapGeo = new THREE.CylinderGeometry(0.36, 0.39, 0.14, 28);
  }

  if (!sharedHitGeo) {
    sharedHitGeo = new THREE.CylinderGeometry(0.56, 0.56, TUBE_HEIGHT + 0.35, 16);
  }

  return {
    outerGlassGeo: sharedOuterGlassGeo,
    innerGlassGeo: sharedInnerGlassGeo,
    bottomReflectionGeo: sharedBottomReflectionGeo,
    bottomCapGeo: sharedBottomCapGeo,
    unitCylinderGeo: sharedUnitCylinderGeo,
    meniscusGeo: sharedMeniscusGeo,
    layerSeparatorGeo: sharedLayerSeparatorGeo,
    lipGeo: sharedLipGeo,
    innerLipGeo: sharedInnerLipGeo,
    haloGeo: sharedHaloGeo,
    baseReflectionGeo: sharedBaseReflectionGeo,
    capGeo: sharedCapGeo,
    hitGeo: sharedHitGeo,
  };
}

const symbolTextureCache = new Map<ColorId, THREE.CanvasTexture>();
function getSymbolTexture(colorId: ColorId): THREE.CanvasTexture {
  const existing = symbolTextureCache.get(colorId);
  if (existing) return existing;

  const def = getLiquidColor(colorId);
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, 128, 128);
  ctx.fillStyle = 'rgba(16, 21, 43, 0.68)';
  ctx.beginPath();
  ctx.arc(64, 64, 38, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = 'rgba(217, 240, 255, 0.85)';
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.fillStyle = '#F4F7FF';
  ctx.font = 'bold 46px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(def.symbol, 64, 67);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  symbolTextureCache.set(colorId, tex);
  return tex;
}

const sharedLiquidMaterialCache = new Map<ColorId, THREE.MeshPhysicalMaterial>();
function getLiquidMaterial(colorId: ColorId): THREE.MeshPhysicalMaterial {
  const existing = sharedLiquidMaterialCache.get(colorId);
  if (existing) return existing;
  const def = getLiquidColor(colorId);
  const mat = new THREE.MeshPhysicalMaterial({
    color: def.hex,
    emissive: def.emissiveHex,
    emissiveIntensity: 0.24,
    roughness: 0.1,
    metalness: 0.02,
    clearcoat: 0.85,
    clearcoatRoughness: 0.06,
    envMapIntensity: 1.25,
  });
  sharedLiquidMaterialCache.set(colorId, mat);
  return mat;
}

const sharedMeniscusMaterialCache = new Map<ColorId, THREE.MeshPhysicalMaterial>();
function getMeniscusMaterial(colorId: ColorId): THREE.MeshPhysicalMaterial {
  const existing = sharedMeniscusMaterialCache.get(colorId);
  if (existing) return existing;
  const def = getLiquidColor(colorId);
  const mat = new THREE.MeshPhysicalMaterial({
    color: def.topHex,
    emissive: def.emissiveHex,
    emissiveIntensity: 0.3,
    roughness: 0.05,
    metalness: 0.04,
    clearcoat: 1.0,
    clearcoatRoughness: 0.03,
    envMapIntensity: 1.45,
  });
  sharedMeniscusMaterialCache.set(colorId, mat);
  return mat;
}

const sharedSeparatorMaterial = new THREE.MeshBasicMaterial({
  color: '#0D1326',
  transparent: true,
  opacity: 0.36,
  depthWrite: false,
});

function createFresnelGlassMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uEdgeColor: { value: new THREE.Color('#9BB8D8') },
      uHighlightColor: { value: new THREE.Color('#D9F0FF') },
      uIntensity: { value: 0.48 },
    },
    vertexShader: `
      varying vec3 vNormalView;
      varying vec3 vViewDir;
      varying vec3 vLocalPos;
      void main() {
        vLocalPos = position;
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        vNormalView = normalize(normalMatrix * normal);
        vViewDir = normalize(-mvPosition.xyz);
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: `
      uniform vec3 uEdgeColor;
      uniform vec3 uHighlightColor;
      uniform float uIntensity;
      varying vec3 vNormalView;
      varying vec3 vViewDir;
      varying vec3 vLocalPos;
      void main() {
        float ndotv = abs(dot(normalize(vNormalView), normalize(vViewDir)));
        float fresnel = pow(1.0 - ndotv, 2.2);
        // Subtle vertical specular glass reflection ribbon on left-front
        float specBand = smoothstep(0.62, 0.94, vNormalView.z) * smoothstep(-0.32, -0.05, -vNormalView.x);
        // Bottom curved glass reflection boost
        float bottomBoost = smoothstep(0.65, 0.02, vLocalPos.y) * 0.42;
        vec3 col = mix(uEdgeColor, uHighlightColor, clamp(specBand * 0.65 + bottomBoost, 0.0, 1.0));
        float alpha = clamp((fresnel * 0.85 + specBand * 0.22 + bottomBoost * fresnel) * uIntensity, 0.0, 0.85);
        gl_FragColor = vec4(col, alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.FrontSide,
  });
}

export const GlassTube3D: React.FC<GlassTube3DProps> = ({
  index,
  tube,
  basePosition,
  isSelected,
  isValidDest,
  isHovered,
  hintRole,
  shakeToken,
  isSoftwareGl,
  showSymbols,
  reducedMotion,
  accentColor,
  secondaryAccentColor = '#45D6E8',
  glassEdgeColor = '#D6C4FF',
  glassRimHighlight = '#FFFFFF',
  glassInteriorTint = '#7C52C9',
  onSelect,
  onHover,
  registerGroupRef,
  animOverridesRef,
}) => {
  const groupRef = useRef<THREE.Group | null>(null);
  const haloRef = useRef<THREE.Mesh>(null);
  const meniscusRef = useRef<THREE.Mesh>(null);
  const bottomDomeRef = useRef<THREE.Mesh>(null);
  const unitMeshRefs = useRef<(THREE.Mesh | null)[]>([]);
  const dynamicTopFillRef = useRef<THREE.Mesh>(null);
  const dynamicBottomFillRef = useRef<THREE.Mesh>(null);
  const shakeElapsedRef = useRef<number>(-1);
  const lastShakeTokenRef = useRef<number>(0);

  const geos = useMemo(() => getSharedGeometries(), []);
  const complete = isTubeComplete(tube);
  const isEmpty = tube.length === 0;

  useEffect(() => {
    if (shakeToken > 0 && shakeToken !== lastShakeTokenRef.current) {
      lastShakeTokenRef.current = shakeToken;
      if (!reducedMotion) {
        shakeElapsedRef.current = 0;
      }
    }
  }, [shakeToken, reducedMotion]);

  const outerGlassMaterial = useMemo(() => {
    if (isSoftwareGl) {
      return new THREE.MeshPhysicalMaterial({
        color: glassEdgeColor,
        transparent: true,
        opacity: isEmpty ? 0.34 : 0.26,
        roughness: 0.08,
        metalness: 0.06,
        clearcoat: 1.0,
        clearcoatRoughness: 0.04,
        envMapIntensity: 1.8,
        depthWrite: false,
      });
    }
    return new THREE.MeshPhysicalMaterial({
      color: glassRimHighlight,
      attenuationColor: new THREE.Color(glassEdgeColor),
      attenuationDistance: 1.55,
      transmission: 0.84,
      ior: 1.5,
      thickness: 0.34,
      roughness: 0.05,
      metalness: 0.0,
      clearcoat: 1.0,
      clearcoatRoughness: 0.03,
      specularColor: new THREE.Color(glassRimHighlight),
      specularIntensity: 1.0,
      envMapIntensity: 1.75,
      transparent: true,
      opacity: 0.96,
      depthWrite: false,
    });
  }, [isSoftwareGl, isEmpty, glassEdgeColor, glassRimHighlight]);

  const innerTintMaterial = useMemo(() => {
    return new THREE.MeshPhysicalMaterial({
      color: glassInteriorTint,
      transparent: true,
      opacity: isEmpty ? 0.19 : 0.11,
      roughness: 0.18,
      metalness: 0.05,
      envMapIntensity: 1.1,
      side: THREE.BackSide,
      depthWrite: false,
    });
  }, [glassInteriorTint, isEmpty]);

  const fresnelMaterial = useMemo(() => createFresnelGlassMaterial(), []);

  useEffect(() => {
    if (isSelected) {
      fresnelMaterial.uniforms.uEdgeColor.value.set(secondaryAccentColor);
      fresnelMaterial.uniforms.uHighlightColor.value.set(glassRimHighlight);
      fresnelMaterial.uniforms.uIntensity.value = 0.85;
    } else if (hintRole === 'source') {
      fresnelMaterial.uniforms.uEdgeColor.value.set(secondaryAccentColor);
      fresnelMaterial.uniforms.uHighlightColor.value.set(glassRimHighlight);
      fresnelMaterial.uniforms.uIntensity.value = 0.78;
    } else if (hintRole === 'dest') {
      fresnelMaterial.uniforms.uEdgeColor.value.set('#34D399');
      fresnelMaterial.uniforms.uHighlightColor.value.set(glassRimHighlight);
      fresnelMaterial.uniforms.uIntensity.value = 0.72;
    } else if (isValidDest) {
      fresnelMaterial.uniforms.uEdgeColor.value.set(secondaryAccentColor);
      fresnelMaterial.uniforms.uHighlightColor.value.set(glassRimHighlight);
      fresnelMaterial.uniforms.uIntensity.value = 0.6;
    } else if (complete) {
      fresnelMaterial.uniforms.uEdgeColor.value.set('#34D399');
      fresnelMaterial.uniforms.uHighlightColor.value.set(glassRimHighlight);
      fresnelMaterial.uniforms.uIntensity.value = 0.54;
    } else {
      fresnelMaterial.uniforms.uEdgeColor.value.set(glassEdgeColor);
      fresnelMaterial.uniforms.uHighlightColor.value.set(glassRimHighlight);
      fresnelMaterial.uniforms.uIntensity.value = isEmpty ? 0.56 : 0.44;
    }
  }, [
    fresnelMaterial,
    isSelected,
    isValidDest,
    hintRole,
    complete,
    isEmpty,
    secondaryAccentColor,
    glassEdgeColor,
    glassRimHighlight,
  ]);

  const rimMaterial = useMemo(() => {
    const color = complete
      ? '#6EE7B7'
      : isSelected
      ? secondaryAccentColor
      : isValidDest
      ? '#8CE8F5'
      : glassRimHighlight;

    const emissive = complete
      ? '#10B981'
      : isSelected
      ? secondaryAccentColor
      : isValidDest
      ? secondaryAccentColor
      : glassEdgeColor;

    const emissiveIntensity = complete
      ? 0.42
      : isSelected
      ? 0.78
      : isValidDest
      ? 0.34
      : 0.22;

    return new THREE.MeshStandardMaterial({
      color,
      emissive,
      emissiveIntensity,
      roughness: 0.14,
      metalness: 0.65,
    });
  }, [complete, isSelected, isValidDest, secondaryAccentColor, glassRimHighlight, glassEdgeColor]);

  const bottomReflectionMaterial = useMemo(() => {
    return new THREE.MeshPhysicalMaterial({
      color: glassRimHighlight,
      emissive: isSelected ? secondaryAccentColor : glassEdgeColor,
      emissiveIntensity: isSelected ? 0.26 : 0.12,
      transparent: true,
      opacity: isEmpty ? 0.28 : 0.18,
      roughness: 0.08,
      metalness: 0.1,
      clearcoat: 1.0,
      depthWrite: false,
    });
  }, [glassRimHighlight, glassEdgeColor, secondaryAccentColor, isSelected, isEmpty]);

  useFrame((state, delta) => {
    const grp = groupRef.current;
    if (!grp) return;

    const override = animOverridesRef.current[index];
    const isPourAnimatingHere = Boolean(override);

    if (!isPourAnimatingHere) {
      let shakeOffsetX = 0;
      if (shakeElapsedRef.current >= 0) {
        shakeElapsedRef.current += delta;
        const duration = 0.34;
        if (shakeElapsedRef.current >= duration) {
          shakeElapsedRef.current = -1;
        } else {
          const decay = 1 - shakeElapsedRef.current / duration;
          shakeOffsetX = Math.sin(shakeElapsedRef.current * 44) * 0.11 * decay;
        }
      }

      const targetY =
        basePosition[1] +
        (isSelected ? 0.42 : isValidDest ? 0.08 : isHovered && !complete ? 0.09 : 0);
      const lerpLambda = reducedMotion ? 24 : 11;
      const targetX = basePosition[0] + shakeOffsetX;
      grp.position.x =
        shakeOffsetX !== 0
          ? targetX
          : THREE.MathUtils.damp(grp.position.x, basePosition[0], lerpLambda, delta);
      grp.position.y = THREE.MathUtils.damp(grp.position.y, targetY, lerpLambda, delta);
      grp.position.z = THREE.MathUtils.damp(grp.position.z, basePosition[2], lerpLambda, delta);
      grp.rotation.z = THREE.MathUtils.damp(grp.rotation.z, 0, lerpLambda, delta);
    }

    if (haloRef.current) {
      const mat = haloRef.current.material as THREE.MeshBasicMaterial;
      if (hintRole) {
        mat.opacity = 0.55 + Math.sin(state.clock.elapsedTime * 5.5) * 0.25;
        haloRef.current.scale.setScalar(1.04 + Math.sin(state.clock.elapsedTime * 5.5) * 0.06);
      } else if (isSelected) {
        mat.opacity = 0.85;
        haloRef.current.scale.setScalar(1.07);
      } else if (isValidDest) {
        mat.opacity = 0.44 + Math.sin(state.clock.elapsedTime * 3.5) * 0.08;
        haloRef.current.scale.setScalar(1.02);
      } else if (isHovered && !complete) {
        mat.opacity = 0.36;
        haloRef.current.scale.setScalar(1.0);
      } else if (complete) {
        mat.opacity = 0.28;
        haloRef.current.scale.setScalar(0.97);
      } else {
        // Subtle icy footprint even on idle/empty tubes for clean spatial grounding
        mat.opacity = isEmpty ? 0.16 : 0.08;
        haloRef.current.scale.setScalar(0.95);
      }
    }

    // Smoothly drain source liquid layers top-down
    const drain = override ? override.drainCount : 0;
    const remaining = Math.max(0, tube.length - drain);

    for (let u = 0; u < tube.length; u++) {
      const mesh = unitMeshRefs.current[u];
      if (!mesh) continue;
      const defaultCenterY = LIQUID_BASE_Y + u * UNIT_HEIGHT + UNIT_HEIGHT * 0.5;
      if (remaining >= u + 1) {
        mesh.visible = true;
        mesh.scale.set(1, 1, 1);
        mesh.position.y = defaultCenterY;
      } else if (remaining > u + 0.01) {
        const frac = remaining - u;
        mesh.visible = true;
        mesh.scale.set(1, frac, 1);
        mesh.position.y = LIQUID_BASE_Y + u * UNIT_HEIGHT + frac * UNIT_HEIGHT * 0.5;
      } else {
        mesh.visible = false;
      }
    }

    if (bottomDomeRef.current) {
      bottomDomeRef.current.visible = remaining > 0.04;
    }

    // Dynamic incoming liquid rising inside destination tube
    const fill = override ? override.fillCount : 0;
    const incomingColor = override?.incomingColor ?? null;

    if (dynamicBottomFillRef.current) {
      if (tube.length === 0 && fill > 0.04 && incomingColor !== null) {
        dynamicBottomFillRef.current.visible = true;
        dynamicBottomFillRef.current.material = getLiquidMaterial(incomingColor);
      } else {
        dynamicBottomFillRef.current.visible = false;
      }
    }

    if (dynamicTopFillRef.current) {
      if (fill > 0.01 && incomingColor !== null) {
        dynamicTopFillRef.current.visible = true;
        dynamicTopFillRef.current.material = getLiquidMaterial(incomingColor);
        const startY = LIQUID_BASE_Y + tube.length * UNIT_HEIGHT;
        const fillH = fill * UNIT_HEIGHT;
        dynamicTopFillRef.current.position.y = startY + fillH * 0.5;
        dynamicTopFillRef.current.scale.set(1, fillH / UNIT_HEIGHT, 1);
      } else {
        dynamicTopFillRef.current.visible = false;
      }
    }

    // Update meniscus position, material & splash ripple
    if (meniscusRef.current) {
      const visualUnits = Math.max(0, remaining + fill);
      const topColor =
        fill > 0.01 && incomingColor !== null
          ? incomingColor
          : tube.length > 0
          ? tube[tube.length - 1]
          : null;

      if (visualUnits <= 0.03 || topColor === null) {
        meniscusRef.current.visible = false;
      } else {
        meniscusRef.current.visible = true;
        meniscusRef.current.material = getMeniscusMaterial(topColor);
        meniscusRef.current.position.y = LIQUID_BASE_Y + visualUnits * UNIT_HEIGHT;
        const ripple =
          override && override.splashIntensity > 0
            ? 1 + Math.sin(state.clock.elapsedTime * 28) * 0.1 * override.splashIntensity
            : 1;
        meniscusRef.current.scale.set(1, ripple, 1);
      }
    }
  });

  const initialTopColor: ColorId | null = tube.length > 0 ? tube[tube.length - 1] : null;
  const haloColor =
    hintRole === 'source'
      ? secondaryAccentColor
      : hintRole === 'dest'
      ? '#34D399'
      : isSelected
      ? secondaryAccentColor
      : isValidDest
      ? secondaryAccentColor
      : complete
      ? '#34D399'
      : isEmpty
      ? glassEdgeColor
      : accentColor;

  return (
    <group>
      {/* Grounded indicator ring */}
      <mesh
        ref={haloRef}
        geometry={geos.haloGeo}
        position={[basePosition[0], basePosition[1] - 0.03, basePosition[2]]}
        rotation={[-Math.PI / 2, 0, 0]}
      >
        <meshBasicMaterial
          color={haloColor}
          transparent
          opacity={0}
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </mesh>

      {/* Main Tube Group pivoted at bottom-center */}
      <group
        ref={(el) => {
          groupRef.current = el;
          registerGroupRef(index, el);
        }}
        position={basePosition}
      >
        {/* Forgiving invisible tap/click hitbox */}
        <mesh
          geometry={geos.hitGeo}
          position={[0, TUBE_HEIGHT * 0.5, 0]}
          onClick={(e) => {
            e.stopPropagation();
            onSelect(index);
          }}
          onPointerOver={(e) => {
            e.stopPropagation();
            onHover(index);
            document.body.style.cursor = complete ? 'default' : 'pointer';
          }}
          onPointerOut={(e) => {
            e.stopPropagation();
            onHover(null);
            document.body.style.cursor = 'default';
          }}
        >
          <meshBasicMaterial visible={false} />
        </mesh>

        {/* Subtle Blue-Grey Interior Glass Tint Wall (keeps empty tubes clearly legible) */}
        <mesh
          geometry={geos.innerGlassGeo}
          material={innerTintMaterial}
          renderOrder={1}
        />

        {/* Rounded bottom liquid cushion matching tube base */}
        {tube.length > 0 && (
          <mesh
            ref={bottomDomeRef}
            geometry={geos.bottomCapGeo}
            material={getLiquidMaterial(tube[0])}
            renderOrder={2}
          />
        )}

        {/* Stacked Liquid Unit Layers */}
        {tube.map((colorId, unitIdx) => (
          <React.Fragment key={`u-${unitIdx}`}>
            <mesh
              ref={(el) => {
                unitMeshRefs.current[unitIdx] = el;
              }}
              geometry={geos.unitCylinderGeo}
              material={getLiquidMaterial(colorId)}
              position={[0, LIQUID_BASE_Y + unitIdx * UNIT_HEIGHT + UNIT_HEIGHT * 0.5, 0]}
              renderOrder={2}
            />
            {/* Crisp separation ring between distinct adjacent colors */}
            {unitIdx > 0 && tube[unitIdx - 1] !== colorId && (
              <mesh
                geometry={geos.layerSeparatorGeo}
                material={sharedSeparatorMaterial}
                position={[0, LIQUID_BASE_Y + unitIdx * UNIT_HEIGHT, 0]}
                rotation={[Math.PI / 2, 0, 0]}
                renderOrder={4}
              />
            )}
          </React.Fragment>
        ))}

        {/* Accessibility Symbol Sprites */}
        {showSymbols &&
          tube.map((colorId, unitIdx) => {
            if (unitIdx > 0 && tube[unitIdx - 1] === colorId) return null;
            const tex = getSymbolTexture(colorId);
            const y = LIQUID_BASE_Y + unitIdx * UNIT_HEIGHT + UNIT_HEIGHT * 0.5;
            return (
              <sprite
                key={`sym-${unitIdx}`}
                position={[0, y, TUBE_RADIUS + 0.04]}
                scale={[0.32, 0.32, 1]}
                renderOrder={15}
              >
                <spriteMaterial map={tex} transparent depthWrite={false} />
              </sprite>
            );
          })}

        {/* Dynamic Incoming Liquid Bottom Cushion (when pouring into empty tube) */}
        <mesh
          ref={dynamicBottomFillRef}
          geometry={geos.bottomCapGeo}
          material={getLiquidMaterial(0)}
          visible={false}
          renderOrder={3}
        />

        {/* Dynamic Incoming Liquid Fill Bar */}
        <mesh
          ref={dynamicTopFillRef}
          geometry={geos.unitCylinderGeo}
          material={getLiquidMaterial(0)}
          visible={false}
          renderOrder={3}
        />

        {/* Curved Top Liquid Meniscus */}
        <mesh
          ref={meniscusRef}
          geometry={geos.meniscusGeo}
          material={getMeniscusMaterial(initialTopColor ?? 0)}
          position={[0, LIQUID_BASE_Y + tube.length * UNIT_HEIGHT, 0]}
          visible={tube.length > 0}
          renderOrder={4}
        />

        {/* Outer Transparent Glass Vessel */}
        <mesh
          geometry={geos.outerGlassGeo}
          material={outerGlassMaterial}
          castShadow={!isSoftwareGl}
          renderOrder={10}
        />

        {/* Icy-Blue Edge Fresnel & Glass Specular Sheen */}
        <mesh
          geometry={geos.outerGlassGeo}
          material={fresnelMaterial}
          scale={[1.006, 1.002, 1.006]}
          renderOrder={11}
        />

        {/* Visible Glass Reflection on Rounded Bottom */}
        <mesh
          geometry={geos.bottomReflectionGeo}
          material={bottomReflectionMaterial}
          renderOrder={12}
        />

        {/* Bright Rim Highlight Outer Lip */}
        <mesh
          geometry={geos.lipGeo}
          material={rimMaterial}
          position={[0, TUBE_HEIGHT + 0.015, 0]}
          rotation={[Math.PI / 2, 0, 0]}
          renderOrder={12}
        />

        {/* Secondary Fine Inner Rim Lip */}
        <mesh
          geometry={geos.innerLipGeo}
          material={rimMaterial}
          position={[0, TUBE_HEIGHT + 0.02, 0]}
          rotation={[Math.PI / 2, 0, 0]}
          renderOrder={12}
        />

        {/* Completed Crystal Seal Cap */}
        {complete && (
          <mesh
            geometry={geos.capGeo}
            position={[0, TUBE_HEIGHT + 0.08, 0]}
            renderOrder={13}
          >
            <meshPhysicalMaterial
              color="#34D399"
              emissive="#059669"
              emissiveIntensity={0.3}
              roughness={0.16}
              metalness={0.4}
              clearcoat={1}
            />
          </mesh>
        )}

        {/* Subtle Volumetric Graduations */}
        {[1, 2, 3].map((mark) => (
          <mesh
            key={`mark-${mark}`}
            position={[0, LIQUID_BASE_Y + mark * UNIT_HEIGHT, 0]}
            rotation={[Math.PI / 2, 0, 0]}
            renderOrder={12}
          >
            <ringGeometry args={[TUBE_RADIUS + 0.002, TUBE_RADIUS + 0.01, 32]} />
            <meshBasicMaterial
              color={glassRimHighlight}
              transparent
              opacity={isEmpty ? 0.24 : 0.16}
              side={THREE.DoubleSide}
              depthWrite={false}
            />
          </mesh>
        ))}

        {/* Hint Floating Arrow */}
        {hintRole && (
          <mesh position={[0, TUBE_HEIGHT + 0.45, 0]} rotation={[Math.PI, 0, 0]} renderOrder={14}>
            <coneGeometry args={[0.14, 0.26, 16]} />
            <meshStandardMaterial
              color={hintRole === 'source' ? secondaryAccentColor : '#34D399'}
              emissive={hintRole === 'source' ? secondaryAccentColor : '#34D399'}
              emissiveIntensity={0.65}
            />
          </mesh>
        )}

        {/* Soft Glass Reflection Ring + Contact Shadow on Stage Floor */}
        <mesh
          geometry={geos.baseReflectionGeo}
          position={[0, 0.008, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
          renderOrder={1}
        >
          <meshBasicMaterial
            color={isSelected ? secondaryAccentColor : glassEdgeColor}
            transparent
            opacity={isEmpty ? 0.25 : 0.14}
            depthWrite={false}
          />
        </mesh>

        <mesh position={[0, 0.003, 0]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={0}>
          <circleGeometry args={[TUBE_RADIUS * 1.18, 24]} />
          <meshBasicMaterial color="#060914" transparent opacity={0.42} depthWrite={false} />
        </mesh>
      </group>
    </group>
  );
};
