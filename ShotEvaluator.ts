import type { PhysicsBall } from '../physics/PhysicsBall';
import { PhysicsWorld } from '../physics/PhysicsWorld';
import { strike } from '../physics/ShotSolver';
import { RuleEngine } from '../rules/RuleEngine';
import { candidates } from './CandidateGenerator';
export interface Shot { angle: number; power: number; top: number }
/** Plays the shot on a copy with the real physics and rules, then scores the outcome. */
export function evaluate(balls: PhysicsBall[], rules: RuleEngine, shot: Shot, position: boolean, safety: boolean) {
  const copy = balls.map((b) => ({ number: b.number, position: { ...b.position }, velocity: { x: 0, z: 0 },
    angularVelocity: { x: 0, y: 0, z: 0 }, pocketed: b.pocketed, sink: b.pocketed ? 1 : 0 }));
  const world = new PhysicsWorld(copy), next = Object.assign(new RuleEngine(), rules, { groups: [...rules.groups] });
  const before = copy.filter((b) => !b.pocketed).map((b) => b.number);
  strike(copy[0], shot.angle, shot.power, 0, shot.top);
  for (let i = 0; i < 2400 && world.moving; i++) world.step();
  const { foul } = next.resolve(world.record, before);
  if (next.winner !== null) return next.winner === rules.player ? 1000 : -1000;
  if (foul) return -200;
  const leave = () => (candidates(copy, next)[0]?.quality ?? 0) * 40; // for whoever shoots next
  if (next.player === rules.player) return 100 + (position ? leave() : 0);
  return safety ? -leave() : 0;
}
