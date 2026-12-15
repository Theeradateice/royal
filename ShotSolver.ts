import type { PhysicsBall } from './PhysicsBall';
import { PHYSICS as P } from './PhysicsConfig';
/** side/top are the cue tip contact offset, -1..1. */
export function strike(ball: PhysicsBall, angle: number, power: number, side = 0, top = 0) {
  const k = Math.max(1, Math.hypot(side, top)), speed = 0.3 + Math.max(0, Math.min(1, power)) * (P.maxSpeed - 0.3);
  const x = Math.cos(angle) * speed, z = Math.sin(angle) * speed, t = top / k * 1.2;
  ball.velocity = { x, z }; ball.angularVelocity = { x: x * t, y: -side / k * speed * 0.5, z: z * t };
}
