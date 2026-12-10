import React, { useEffect, useMemo } from 'react';
import * as THREE from 'three';

interface BackdropAura3DProps {
  centerColor: string;
  midColor: string;
  bgColor: string;
  floorY?: number;
}

export const BackdropAura3D: React.FC<BackdropAura3DProps> = ({
  centerColor,
  midColor,
  bgColor,
  floorY = -3.45,
}) => {
  const auraTexture = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d')!;

    ctx.clearRect(0, 0, 512, 512);

    // Soft radial violet starburst glow matching reference backdrop
    const grad = ctx.createRadialGradient(256, 256, 12, 256, 256, 256);
    grad.addColorStop(0, centerColor);
    grad.addColorStop(0.45, midColor);
    grad.addColorStop(1, 'rgba(25, 5, 68, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 512);

    // Subtle soft light rays radiating from behind the center tubes
    ctx.save();
    ctx.translate(256, 256);
    for (let i = 0; i < 14; i++) {
      ctx.rotate((Math.PI * 2) / 14);
      const rayGrad = ctx.createLinearGradient(0, 0, 240, 0);
      rayGrad.addColorStop(0, 'rgba(233, 213, 255, 0.24)');
      rayGrad.addColorStop(0.6, 'rgba(168, 85, 247, 0.08)');
      rayGrad.addColorStop(1, 'rgba(168, 85, 247, 0)');
      ctx.fillStyle = rayGrad;
      ctx.beginPath();
      ctx.moveTo(0, -4);
      ctx.lineTo(240, -28);
      ctx.lineTo(240, 28);
      ctx.lineTo(0, 4);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }, [centerColor, midColor]);

  const floorGlowTexture = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d')!;

    const grad = ctx.createRadialGradient(128, 128, 8, 128, 128, 128);
    grad.addColorStop(0, centerColor);
    grad.addColorStop(0.55, midColor);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }, [centerColor, midColor]);

  useEffect(() => {
    return () => {
      auraTexture.dispose();
      floorGlowTexture.dispose();
    };
  }, [auraTexture, floorGlowTexture]);

  void bgColor;

  return (
    <group>
      {/* Radiant Backdrop Halo */}
      <mesh position={[0, 1.0, -7.2]} renderOrder={-2}>
        <planeGeometry args={[28, 22]} />
        <meshBasicMaterial
          map={auraTexture}
          transparent
          opacity={0.78}
          depthWrite={false}
        />
      </mesh>

      {/* Luminous Stage Floor Pool */}
      <mesh
        position={[0, floorY, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        renderOrder={-1}
      >
        <planeGeometry args={[18, 12]} />
        <meshBasicMaterial
          map={floorGlowTexture}
          transparent
          opacity={0.55}
          depthWrite={false}
        />
      </mesh>
    </group>
  );
};
