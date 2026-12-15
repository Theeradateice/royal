import { BALL } from '../../app/GameConfig';
import type { PhysicsBall } from './PhysicsBall';
import { PHYSICS as P } from './PhysicsConfig';
import { collideBalls } from './BallCollision';
import { collideCushions } from './CushionCollision';
import { findPocket } from './PocketDetection';
import { applyFriction } from './FrictionModel';
export interface ShotRecord { firstHit: number | null; pocketed: number[]; railAfter: boolean; railed: Set<number> }
const blank = (): ShotRecord => ({ firstHit: null, pocketed: [], railAfter: false, railed: new Set() });

export class PhysicsWorld {
  tick = 0; record = blank(); normals: { x: number; z: number; nx: number; nz: number }[] = [];
  private acc = 0; private targets = new Map<PhysicsBall, { x: number; z: number }>();
  /** balls must be ordered by number (cue first): collision order is then stable. */
  constructor(readonly balls: PhysicsBall[]) {}
  get moving() {
    return this.balls.some((b) => b.pocketed ? b.sink < 1
      : b.velocity.x !== 0 || b.velocity.z !== 0 || Math.hypot(b.angularVelocity.x, b.angularVelocity.z) > P.stop);
  }
  beginShot() { this.record = blank(); this.normals = []; }
  update(frame: number) {
    this.acc += Math.min(frame, 0.1);
    for (let n = 0; this.acc >= P.step && n < P.maxSteps; n++) { this.step(); this.acc -= P.step; }
    if (this.acc >= P.step) this.acc = 0;
  }
  step() {
    this.tick++;
    const live = this.balls.filter((b) => !b.pocketed), r = this.record;
    const fastest = Math.max(0, ...live.map((b) => Math.hypot(b.velocity.x, b.velocity.z)));
    const n = Math.max(1, Math.ceil(fastest * P.step / (BALL.radius * 0.25))), dt = P.step / n; // no tunnelling
    for (let k = 0; k < n; k++) {
      for (const b of live) if (!b.pocketed) { b.position.x += b.velocity.x * dt; b.position.z += b.velocity.z * dt; }
      live.forEach((a, i) => { for (const b of live.slice(i + 1)) {
        if (a.pocketed || b.pocketed) continue;
        const hit = collideBalls(a, b); if (!hit) continue;
        this.normals = [...this.normals.slice(-7), hit];
        if (a.number === 0) r.firstHit ??= b.number;
      } });
      for (const b of live) {
        if (b.pocketed) continue;
        if (collideCushions(b)) { if (r.firstHit !== null) r.railAfter = true; if (b.number) r.railed.add(b.number); }
        const pocket = findPocket(b); if (!pocket) continue;
        b.pocketed = true; b.sink = 0; b.velocity = { x: 0, z: 0 }; b.angularVelocity = { x: 0, y: 0, z: 0 };
        this.targets.set(b, pocket); r.pocketed.push(b.number);
      }
    }
    for (const b of this.balls) {
      if (!b.pocketed) applyFriction(b, P.step);
      else if (b.sink < 1) {
        const t = this.targets.get(b)!;
        b.sink = Math.min(1, b.sink + P.step * 3);
        b.position.x += (t.x - b.position.x) * 0.1; b.position.z += (t.z - b.position.z) * 0.1;
      }
    }
  }
}
