import { BALL, POCKETS, TABLE } from '../../app/GameConfig';
import type { PhysicsBall } from './PhysicsBall';
const R = BALL.radius;
export function raycast(balls: PhysicsBall[], x: number, z: number, dx: number, dz: number, skip: number[]) {
  let t = Math.min(dx ? (TABLE.halfX - R - Math.sign(dx) * x) / Math.abs(dx) : 9, dz ? (TABLE.halfZ - R - Math.sign(dz) * z) / Math.abs(dz) : 9);
  let ball: PhysicsBall | undefined;
  const probe = (px: number, pz: number, r: number) => {
    const along = (px - x) * dx + (pz - z) * dz, side = (px - x) ** 2 + (pz - z) ** 2 - along ** 2;
    return along > 0 && side < r * r ? along - Math.sqrt(r * r - side) : Infinity;
  };
  for (const b of balls) if (!b.pocketed && !skip.includes(b.number)) {
    const at = probe(b.position.x, b.position.z, 2 * R); if (at < t) { t = at; ball = b; }
  }
  const pocket = ball ? undefined : POCKETS.find((p) => probe(p.x, p.z, p.r * 0.9) < t + 0.06);
  t = Math.max(t, 0);
  return { x: x + dx * t, z: z + dz * t, ball, pocket };
}
