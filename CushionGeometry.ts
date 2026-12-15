import { TABLE as T } from '../../app/GameConfig';
const { halfX: hx, halfZ: hz, cushion: c } = T, x0 = 0.072, x1 = hx - 0.075, z1 = hz - 0.075;
/** [nose a, nose b, back b, back a] in X/Z. Shared by the mesh and the physics. */
export const CUSHIONS: number[][][] = [-1, 1].flatMap((s) => [
  ...[-1, 1].map((q) => [[q * x0, s * hz], [q * x1, s * hz], [q * (x1 + 0.035), s * (hz + c)], [q * (x0 - 0.016), s * (hz + c)]]),
  [[s * hx, -z1], [s * hx, z1], [s * (hx + c), z1 + 0.035], [s * (hx + c), -z1 - 0.035]]]);
