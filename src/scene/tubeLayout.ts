export interface TubeBoardLayout {
  positions: [number, number, number][];
  tubeScale: number;
  cameraPosition: [number, number, number];
  cameraTarget: [number, number, number];
  fov: number;
}

export function computeTubeBoardLayout(
  tubeCount: number,
  viewportWidth: number,
  viewportHeight: number
): TubeBoardLayout {
  const safeW = Math.max(300, viewportWidth);
  const safeH = Math.max(200, viewportHeight);
  const aspect = safeW / safeH;
  const isPortrait = aspect < 0.88;
  const isCompact = safeW < 640;

  let rows: number[][] = [];

  if (isPortrait) {
    if (tubeCount <= 4) {
      rows = [Array.from({ length: tubeCount }, (_, i) => i)];
    } else if (tubeCount <= 10) {
      const topCount = Math.ceil(tubeCount / 2);
      rows = [
        Array.from({ length: topCount }, (_, i) => i),
        Array.from({ length: tubeCount - topCount }, (_, i) => topCount + i),
      ];
    } else {
      const r1 = 5;
      const r2 = Math.min(5, Math.ceil((tubeCount - r1) / 2));
      const r3 = tubeCount - r1 - r2;
      rows = [
        Array.from({ length: r1 }, (_, i) => i),
        Array.from({ length: r2 }, (_, i) => r1 + i),
        Array.from({ length: r3 }, (_, i) => r1 + r2 + i),
      ];
    }
  } else {
    if (tubeCount <= 7) {
      rows = [Array.from({ length: tubeCount }, (_, i) => i)];
    } else {
      const topCount = Math.ceil(tubeCount / 2);
      rows = [
        Array.from({ length: topCount }, (_, i) => i),
        Array.from({ length: tubeCount - topCount }, (_, i) => topCount + i),
      ];
    }
  }

  const maxRowLen = Math.max(...rows.map((r) => r.length));
  const rowCount = rows.length;

  const tubeSpacingX = safeW < 380 ? 1.24 : isCompact ? 1.34 : 1.58;
  const rowSpacingY = rowCount === 3 ? 3.25 : 3.6;
  const rowSpacingZ = 0.72;

  const positions: [number, number, number][] = new Array(tubeCount);

  const totalHeightSpan = (rowCount - 1) * rowSpacingY;
  const baseCenterY = rowCount === 1 ? -1.05 : -0.9;

  rows.forEach((rowIndices, rIdx) => {
    const count = rowIndices.length;
    const rowWidth = (count - 1) * tubeSpacingX;
    const y = baseCenterY + (totalHeightSpan * 0.5 - rIdx * rowSpacingY);
    const z = (rIdx - (rowCount - 1) * 0.5) * rowSpacingZ;

    rowIndices.forEach((tubeIdx, colIdx) => {
      const x = colIdx * tubeSpacingX - rowWidth * 0.5;
      positions[tubeIdx] = [x, y, z];
    });
  });

  // Ensure generous horizontal & vertical margin so no tube (including lifted/pouring) ever clips
  const neededWidth = Math.max(4.5, (maxRowLen - 1) * tubeSpacingX + 2.45);
  const neededHeight = rowCount === 1 ? 6.0 : rowCount === 2 ? 9.5 : 12.6;

  const fovDeg = isPortrait ? 43 : 38;
  const fovRad = (fovDeg * Math.PI) / 180;
  const tanHalfFov = Math.tan(fovRad / 2);

  const distForHeight = neededHeight / (2 * tanHalfFov);
  const distForWidth = neededWidth / (2 * tanHalfFov * aspect);

  const cameraZ = Math.max(9.0, Math.max(distForHeight, distForWidth) * 1.12);
  const cameraY = rowCount === 1 ? 2.35 : 2.75;
  const targetY = rowCount === 1 ? 0.52 : 0.42;

  return {
    positions,
    tubeScale: 1,
    cameraPosition: [0, cameraY, cameraZ],
    cameraTarget: [0, targetY, 0],
    fov: fovDeg,
  };
}
