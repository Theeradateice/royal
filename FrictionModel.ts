import type { PhysicsBall } from './PhysicsBall';
import { PHYSICS as P } from './PhysicsConfig';
/** Sliding pulls velocity and spin together (this produces follow and draw), then rolling resistance. */
export function applyFriction({ velocity: v, angularVelocity: w }: PhysicsBall, dt: number) {
  const sx = w.x - v.x, sz = w.z - v.z, slip = Math.hypot(sx, sz), a = P.slide * P.g * dt;
  if (slip > 3.5 * a) {
    v.x += sx / slip * a; v.z += sz / slip * a; w.x -= sx / slip * 2.5 * a; w.z -= sz / slip * 2.5 * a;
  } else {
    v.x += sx * 2 / 7; v.z += sz * 2 / 7;
    const speed = Math.hypot(v.x, v.z), k = speed > P.stop ? Math.max(0, speed - P.roll * P.g * dt) / speed : 0;
    v.x *= k; v.z *= k; w.x = v.x; w.z = v.z; if (!k) w.y = 0;
  }
  w.y *= 1 - 0.4 * dt;
}
