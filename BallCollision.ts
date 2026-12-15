import { BALL } from '../../app/GameConfig';
import type { PhysicsBall } from './PhysicsBall';
import { PHYSICS as P } from './PhysicsConfig';
export function collideBalls(a: PhysicsBall, b: PhysicsBall) {
  const dx = b.position.x - a.position.x, dz = b.position.z - a.position.z, d = Math.hypot(dx, dz), D = 2 * BALL.radius;
  if (d >= D) return null;
  const nx = d ? dx / d : 1, nz = d ? dz / d : 0, push = (D - d) / 2;
  a.position.x -= nx * push; a.position.z -= nz * push; b.position.x += nx * push; b.position.z += nz * push;
  const rx = b.velocity.x - a.velocity.x, rz = b.velocity.z - a.velocity.z, vn = rx * nx + rz * nz;
  if (vn < 0) { // equal masses
    const j = -(1 + P.ballE) * vn / 2, max = P.ballFriction * j;
    const jt = Math.max(-max, Math.min(max, -(-rx * nz + rz * nx) / 2));
    const ix = j * nx - jt * nz, iz = j * nz + jt * nx;
    a.velocity.x -= ix; a.velocity.z -= iz; b.velocity.x += ix; b.velocity.z += iz;
  }
  return { x: a.position.x + nx * BALL.radius, z: a.position.z + nz * BALL.radius, nx, nz };
}
