/** A local, smooth magnifying lens: the grid bends but never folds over itself. */
export function sampleDotLens(distance: number, radius: number, strength: number) {
  const t = Math.min(1, Math.max(0, distance / Math.max(radius, 1)));
  const k = Math.min(1.8, Math.max(0, strength));
  const falloff = (1 - t) * (1 - t);
  const magnification = 1 + k * falloff;
  // The radial derivative and tangential scale describe how the local area changes.
  // Use their geometric mean so the particles stay round instead of becoming dashes.
  const radialScale = 1 + k * (1 - t) * (1 - 3 * t);
  return {
    magnification,
    particleScale: Math.sqrt(magnification * radialScale),
  };
}
