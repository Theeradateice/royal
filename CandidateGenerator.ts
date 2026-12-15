import { BALL, POCKETS, TABLE } from '../../app/GameConfig';
import type { PhysicsBall } from '../physics/PhysicsBall';
import { groupOf, type RuleEngine } from '../rules/RuleEngine';
type P = { x: number; z: number };
const R = BALL.radius;
export function legalTargets(balls: PhysicsBall[], rules: RuleEngine) {
  const on = balls.filter((b) => b.number && !b.pocketed), g = rules.groups[rules.player];
  const own = on.filter((b) => g ? groupOf(b.number) === g : b.number !== 8);
  return own.length ? own : on.filter((b) => b.number === 8);
}
function clear(balls: PhysicsBall[], a: P, b: P, skip: number) {
  const ex = b.x - a.x, ez = b.z - a.z;
  return balls.every((o) => {
    if (o.pocketed || !o.number || o.number === skip) return true;
    const t = Math.max(0, Math.min(1, ((o.position.x - a.x) * ex + (o.position.z - a.z) * ez) / (ex * ex + ez * ez || 1)));
    return Math.hypot(o.position.x - a.x - ex * t, o.position.z - a.z - ez * t) >= 1.96 * R;
  });
}
/** Ghost-ball shots, best first; banks mirror the pocket in the opposite long rail. */
export function candidates(balls: PhysicsBall[], rules: RuleEngine, banks = false) {
  const cue = balls[0].position, out: { angle: number; quality: number; target: number }[] = [];
  for (const { number, position: o } of legalTargets(balls, rules)) for (const p of POCKETS) {
    const rail = -Math.sign(p.z) * (TABLE.halfZ - R), aim = { x: p.x * 0.98, z: p.z * 0.96 };
    for (const bank of banks ? [false, true] : [false]) {
      const to = bank ? { x: aim.x, z: 2 * rail - aim.z } : aim, len = Math.hypot(to.x - o.x, to.z - o.z);
      const ux = (to.x - o.x) / len, uz = (to.z - o.z) / len, ghost = { x: o.x - ux * 2 * R, z: o.z - uz * 2 * R };
      const vx = ghost.x - cue.x, vz = ghost.z - cue.z, d = Math.hypot(vx, vz), cut = (vx * ux + vz * uz) / d;
      if (!(cut > 0.3) || Math.abs(ghost.x) > TABLE.halfX - R || Math.abs(ghost.z) > TABLE.halfZ - R) continue;
      const end = bank ? { x: o.x + ux * (rail - o.z) / uz, z: rail } : to;
      if (!clear(balls, cue, ghost, number) || !clear(balls, o, end, number) || (bank && !clear(balls, end, aim, number))) continue;
      out.push({ angle: Math.atan2(vz, vx), target: number, quality: cut * cut / ((0.4 + d) * (0.4 + len)) * (bank ? 0.3 : 1) });
    }
  }
  return out.sort((a, b) => b.quality - a.quality);
}
