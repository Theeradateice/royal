import { BALL, TABLE } from '../app/GameConfig';
import { rackPositions } from './balls/rack';
import type { PhysicsBall } from './physics/PhysicsBall';
import { PhysicsWorld } from './physics/PhysicsWorld';
import { strike } from './physics/ShotSolver';
import { RuleEngine } from './rules/RuleEngine';
export type MatchState = 'MENU' | 'RACK_SETUP' | 'BREAK_READY' | 'AIMING' | 'SHOOTING' | 'BALLS_MOVING' | 'FOUL'
  | 'BALL_IN_HAND' | 'TURN_CHANGE' | 'MATCH_WON' | 'MATCH_LOST' | 'MATCH_RESULT' | 'PAUSED';

export class Match {
  state: MatchState = 'MENU'; history: MatchState[] = []; world!: PhysicsWorld; rules!: RuleEngine;
  time = 0; stats = [0, 1].map(() => ({ shots: 0, potted: 0, fouls: 0, hits: 0 }));
  private before: number[] = []; private resumeTo: MatchState = 'MENU';
  constructor(readonly balls: PhysicsBall[], readonly practice = false) { this.reset(); }
  private set(s: MatchState) { this.state = s; this.history.push(s); }
  reset() {
    this.set('RACK_SETUP'); this.time = 0; this.stats.forEach((s) => Object.assign(s, { shots: 0, potted: 0, fouls: 0, hits: 0 })); this.world = new PhysicsWorld(this.balls); this.rules = new RuleEngine();
    const spots = new Map(rackPositions().map((p) => [p.n, p]));
    for (const b of this.balls) {
      const { x, z } = spots.get(b.number)!;
      Object.assign(b, { position: { x, z }, velocity: { x: 0, z: 0 }, angularVelocity: { x: 0, y: 0, z: 0 }, pocketed: false, sink: 0 });
    }
    this.set('BREAK_READY');
  }
  get canShoot() { return this.state === 'AIMING' || this.state === 'BREAK_READY'; }
  shoot(angle: number, power: number, side = 0, top = 0) {
    if (!this.canShoot) return false;
    this.before = this.balls.filter((b) => !b.pocketed).map((b) => b.number);
    this.world.beginShot(); this.set('SHOOTING');
    strike(this.balls[0], angle, power, side, top); this.set('BALLS_MOVING');
    return true;
  }
  update(dt: number) {
    if (this.state !== 'PAUSED') this.time += dt;
    if (this.state !== 'BALLS_MOVING') return;
    this.world.update(dt);
    if (!this.world.moving) this.resolve();
  }
  private resolve() {
    const shot = this.world.record, player = this.rules.player;
    const result = this.practice ? { foul: shot.pocketed.includes(0), respot8: false } : this.rules.resolve(shot, this.before);
    const s = this.stats[player], potted = shot.pocketed.filter((n) => n).length;
    s.shots++; s.potted += potted; if (result.foul) s.fouls++; else if (potted) s.hits++;
    if (this.rules.winner !== null) {
      this.set(this.rules.winner === 0 ? 'MATCH_WON' : 'MATCH_LOST'); this.set('MATCH_RESULT'); return;
    }
    if (result.respot8) this.spot(this.balls[8], TABLE.halfX / 2);
    if (result.foul) {
      this.set('FOUL'); if (this.balls[0].pocketed) this.spot(this.balls[0], -TABLE.halfX / 2);
      this.set('BALL_IN_HAND');
    } else { if (player !== this.rules.player) this.set('TURN_CHANGE'); this.set('AIMING'); }
  }
  private free(ball: PhysicsBall, x: number, z: number) {
    return Math.abs(x) <= TABLE.halfX - BALL.radius && Math.abs(z) <= TABLE.halfZ - BALL.radius
      && this.balls.every((b) => b === ball || b.pocketed || Math.hypot(b.position.x - x, b.position.z - z) > 2 * BALL.radius);
  }
  private spot(ball: PhysicsBall, from: number) {
    let x = from; for (let i = 0; i < 200 && !this.free(ball, x, 0); i++) x = from + (i % 2 ? -1 : 1) * Math.ceil((i + 1) / 2) * 0.012;
    Object.assign(ball, { position: { x, z: 0 }, pocketed: false, sink: 0 });
  }
  placeCue(x: number, z: number) {
    if (this.state !== 'BALL_IN_HAND' || !this.free(this.balls[0], x, z)) return false;
    this.balls[0].position = { x, z }; return true;
  }
  takeCue() { if (this.practice && this.canShoot) this.set('BALL_IN_HAND'); }
  confirmPlacement() { if (this.state === 'BALL_IN_HAND') this.set('AIMING'); }
  pause() { if (this.state !== 'PAUSED') { this.resumeTo = this.state; this.set('PAUSED'); } }
  resume() { if (this.state === 'PAUSED') this.set(this.resumeTo); }
}
