import { POCKETS, TABLE } from '../../app/GameConfig';
import type { PhysicsBall } from './PhysicsBall';
const dist = (b: PhysicsBall, p: { x: number; z: number }) => Math.hypot(b.position.x - p.x, b.position.z - p.z);
export function findPocket(b: PhysicsBall) {
  const out = Math.abs(b.position.x) > TABLE.halfX + 0.1 || Math.abs(b.position.z) > TABLE.halfZ + 0.1; // safety net
  return POCKETS.find((p) => dist(b, p) < p.r) ?? (out ? [...POCKETS].sort((m, n) => dist(b, m) - dist(b, n))[0] : undefined);
}
