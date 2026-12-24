/**
 * Page-turn geometry: rolls a flat sheet around a cylinder whose axis sweeps
 * across the page, the way a hand lifts a sheet off a pad.
 */
export interface Curl {
  /** Unit vector pointing towards the edge that lifts first. */
  readonly dirX: number;
  readonly dirY: number;
  /** Where the fold is, measured along that direction. */
  readonly line: number;
  readonly radius: number;
}

/** Reads flat xyz triples from `base` and writes the curled ones into `out`. */
export function applyCurl(base: Float32Array, out: Float32Array, curl: Curl): void {
  const { dirX, dirY, line, radius } = curl;
  for (let i = 0; i < base.length; i += 3) {
    const x = base[i];
    const y = base[i + 1];
    const z = base[i + 2];
    const d = x * dirX + y * dirY;
    const past = d - line;
    if (past <= 0) {
      out[i] = x;
      out[i + 1] = y;
      out[i + 2] = z;
      continue;
    }
    const theta = past / radius;
    const rolled = theta < Math.PI;
    const along = rolled ? line + radius * Math.sin(theta) : line - (past - Math.PI * radius);
    const lift = rolled ? radius * (1 - Math.cos(theta)) : 2 * radius;
    out[i] = x + dirX * (along - d);
    out[i + 1] = y + dirY * (along - d);
    out[i + 2] = z + lift;
  }
}
