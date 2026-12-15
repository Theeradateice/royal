import { BALL, POCKETS } from '../../app/GameConfig';
import type { Match } from '../Match';
import type { PhysicsBall } from '../physics/PhysicsBall';
import type { RuleEngine } from '../rules/RuleEngine';
import { candidates, legalTargets } from './CandidateGenerator';
import { LEVELS, type Level } from './DifficultyConfig';
import { evaluate, type Shot } from './ShotEvaluator';

export class PoolAI {
  info = '';
  constructor(public level: Level = 'medium', private random = Math.random) {}
  async plan(balls: PhysicsBall[], rules: RuleEngine, rest = () => new Promise<unknown>((r) => setTimeout(r))): Promise<Shot> {
    const c = LEVELS[this.level], cue = balls[0].position, noise = () => (this.random() * 2 - 1) * c.error;
    const toward = (p: { x: number; z: number }) => Math.atan2(p.z - cue.z, p.x - cue.x);
    if (rules.breaking) return { angle: toward(balls[1].position) + noise(), power: 1, top: 0 };
    let best: Shot = { angle: 0, power: 0.4, top: 0 }, score = -Infinity, tried = 0;
    const attempt = async (shots: Shot[]) => {
      for (const s of shots) {
        const v = evaluate(balls, rules, s, c.position, c.safety); tried++;
        if (v > score) { score = v; best = s; }
        await rest();
      }
    };
    await attempt(candidates(balls, rules, c.banks).slice(0, c.candidates)
      .flatMap((k) => c.powers.flatMap((power) => c.spins.map((top) => ({ angle: k.angle, power, top })))));
    if (score < 100) await attempt(legalTargets(balls, rules).flatMap((t) => [-0.03, 0, 0.03].map((o) => ({ angle: toward(t.position) + o, power: c.safety ? 0.22 : 0.4, top: 0 }))));
    if (score < -100) await attempt(Array.from({ length: 36 }, (_, i) => ({ angle: i * Math.PI / 18, power: 0.4, top: 0 })));
    this.info = `AI ${this.level}: ${tried} shots simulated, score ${score.toFixed(0)}`;
    return { ...best, angle: best.angle + noise() };
  }
  /** Ball in hand: try spots behind each target and keep the best. */
  place(m: Match) {
    let best: { x: number; z: number } | undefined, score = -1;
    for (const t of legalTargets(m.balls, m.rules)) for (const p of POCKETS) {
      const dx = p.x - t.position.x, dz = p.z - t.position.z, d = Math.hypot(dx, dz);
      const x = t.position.x - dx / d * 0.25, z = t.position.z - dz / d * 0.25;
      if (!m.placeCue(x, z)) continue;
      const q = candidates(m.balls, m.rules)[0]?.quality ?? 0;
      if (q > score) { score = q; best = { x, z }; }
    }
    if (best) m.placeCue(best.x, best.z);
    else for (let i = 0; i < 400 && !m.placeCue(-1 + (i % 20) * 0.1, -0.5 + Math.floor(i / 20) * BALL.radius * 2); i++);
    m.confirmPlacement();
  }
}
