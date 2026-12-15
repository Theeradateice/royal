import { Renderer } from '../core/Renderer';
import { DebugOverlay } from '../core/DebugOverlay';
import { createTable } from '../game/table/PoolTable';
import { createBalls } from '../game/balls/BallFactory';
import type { Ball } from '../game/balls/Ball';
import { Cue } from '../game/cue/Cue';
import { Match } from '../game/Match';
import { PoolAI } from '../game/ai/PoolAI';
import type { Level } from '../game/ai/DifficultyConfig';
import { STEPS } from '../game/Tutorial';
import { UIManager } from '../ui/UIManager';
import { bindSpinPad, showSpin } from '../ui/components/SpinPad';
import type { GameState, Mode, Screen } from './GameState';

const clean = (s: string) => s.replace(/[<>&"'`]/g, '').slice(0, 14);
function load() { try { return clean(localStorage.getItem('rc.name') ?? ''); } catch { return ''; } }
const frame = () => new Promise((r) => requestAnimationFrame(r));

export class GameApp {
  private state: GameState = { screen: 'loading', mode: 'play', name: load(), quality: matchMedia('(pointer: coarse)').matches ? 'low' : 'high' };
  private ui: UIManager; private view!: Renderer; private cue!: Cue; private balls!: Ball[]; private match!: Match;
  private debug!: DebugOverlay; private debugOn = false; private spin = { side: 0, top: 0 };
  private ai = new PoolAI(); private job = 0; private thinking = false; private turn = 0; private step = 0; private shotTop = 0; private rolling = false;

  constructor(private stage: HTMLElement, private root: HTMLElement) {
    this.ui = new UIManager(root, (a) => this.action(a), (id, v) => this.input(id, v));
    bindSpinPad(root, (side, top) => { if (this.human) this.spin = { side, top }; });
    addEventListener('keydown', (e) => this.key(e));
  }
  private get human() { return this.state.screen === 'hud' && !this.cue.busy && !(this.state.mode === 'play' && this.match.rules.player === 1); }

  async start() {
    const load = async (p: number, t: string) => { this.ui.loading(p, t); await frame(); };
    await load(10, 'Lighting the hall'); this.view = new Renderer(this.stage);
    await load(40, 'Building the table'); createTable(this.view.scene);
    await load(70, 'Racking the balls'); this.balls = createBalls(this.view.scene);
    await load(90, 'Chalking the cue'); this.cue = new Cue(this.view.scene, this.balls);
    this.view.setQuality(this.state.quality); this.match = new Match(this.balls); this.debug = new DebugOverlay(this.view.scene);
    let finger: number | null = null; // one pointer aims; others may use the controls
    const aim = (e: PointerEvent) => {
      if (e.pointerId !== finger || !this.human) return;
      const p = this.view.pick(e); if (!p) return;
      if (this.match.state === 'BALL_IN_HAND') this.match.placeCue(p.x, p.z);
      else if (this.match.canShoot) { this.cue.aimAt(p.x, p.z); this.lesson('aim'); }
    };
    const c = this.view.canvas;
    c.addEventListener('pointerdown', (e) => { if (finger === null) { finger = e.pointerId; c.setPointerCapture(finger); aim(e); } });
    c.addEventListener('pointermove', aim);
    for (const type of ['pointerup', 'pointercancel'] as const) c.addEventListener(type, (e) => { if (e.pointerId === finger) finger = null; });
    document.addEventListener('visibilitychange', () => { if (document.hidden && this.state.screen === 'hud') this.go('pause'); });
    this.go('menu');
    let last = performance.now();
    const loop = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.1); last = now;
      if (this.state.screen === 'hud') this.tick(dt);
      this.view.render(); requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }

  private newMatch(mode: Mode) {
    this.job++; this.thinking = this.rolling = false; this.cue.cancel(); this.state.mode = mode;
    this.match = new Match(this.balls, mode === 'practice' || mode === 'tutorial');
    this.turn = this.step = 0; this.resetAim(); if (mode === 'tutorial') this.layout();
    this.balls.forEach((b) => b.sync()); this.go('hud');
  }
  private resetAim() { this.cue.angle = 0; this.cue.power = 0.6; this.spin = { side: 0, top: 0 }; }
  private layout() {
    const spots = STEPS[this.step].balls;
    for (const b of this.balls) {
      const s = spots.find(([n]) => n === b.number);
      Object.assign(b, { pocketed: !s, sink: s ? 0 : 1, velocity: { x: 0, z: 0 }, angularVelocity: { x: 0, y: 0, z: 0 } });
      if (s) b.position = { x: s[1], z: s[2] };
    }
    this.match.state = 'AIMING'; this.balls.forEach((b) => b.sync());
  }
  private lesson(event: string) {
    if (this.state.mode !== 'tutorial') return;
    const potted = event === 'rest' ? this.match.world.record.pocketed : [];
    if (STEPS[this.step].done(event, potted, this.shotTop)) {
      if (++this.step === STEPS.length) { this.step = 0; this.go('menu'); } else if (event === 'rest') this.layout();
    } else if (event === 'rest') this.layout(); // try again
  }

  private shoot(angle = this.cue.angle, power = this.cue.power, side = this.spin.side, top = this.spin.top) {
    if (!this.match.canShoot || this.cue.busy) return;
    this.shotTop = top; this.cue.angle = angle; this.cue.power = power;
    this.cue.strike(() => { this.rolling = this.match.shoot(angle, power, side, top); });
  }
  private async playAI() {
    const job = ++this.job, m = this.match; this.thinking = true;
    await new Promise((r) => setTimeout(r, 500));
    const alive = () => job === this.job && this.state.screen === 'hud';
    if (alive()) {
      if (m.state === 'BALL_IN_HAND') this.ai.place(m);
      const shot = await this.ai.plan(m.balls, m.rules);
      if (alive()) this.shoot(shot.angle, shot.power, 0, shot.top);
    }
    if (job === this.job) this.thinking = false; // a paused turn is planned again on resume
  }

  private tick(dt: number) {
    const m = this.match, r = m.rules, mode = this.state.mode;
    this.cue.animate(dt); m.update(dt); this.balls.forEach((b) => b.sync(dt));
    if (this.rolling && m.state !== 'BALLS_MOVING') { this.rolling = false; this.lesson('rest'); if (this.state.screen !== 'hud') return; }
    if (m.state === 'MATCH_RESULT') return this.result();
    if (r.player !== this.turn && !this.cue.busy) {
      this.turn = r.player; this.resetAim();
      if (mode === 'local') { this.go('handoff'); this.ui.text('who', `${this.playerName(r.player)}’s turn`); return; }
    }
    const aiTurn = mode === 'play' && r.player === 1;
    if (aiTurn && !this.thinking && !this.cue.busy && (m.canShoot || m.state === 'BALL_IN_HAND')) void this.playAI();
    if (!this.cue.busy) { this.cue.setVisible(m.canShoot, m.canShoot && !aiTurn); if (m.canShoot) this.cue.update(); }
    for (const i of [0, 1]) {
      const g = r.groups[i], left = this.balls.filter((b) => !b.pocketed && (g === 'solid' ? b.number > 0 && b.number < 8 : b.number > 8)).length;
      this.ui.text('p' + i, m.practice ? (i ? '' : this.state.mode === 'tutorial' ? `Step ${this.step + 1} of ${STEPS.length}` : 'Solo table')
        : `${r.player === i ? '▶ ' : ''}${this.playerName(i)}: ${g ? `${g}s, ${left || 'on the 8'}` : 'open'}`);
    }
    this.ui.text('msg', mode === 'tutorial' ? STEPS[this.step].text : m.state === 'BALLS_MOVING' ? 'Balls rolling'
      : aiTurn ? 'Opponent is thinking' : m.state === 'BALL_IN_HAND' ? `Drag to place the cue ball${m.practice ? '' : ` (${r.message})`}` : m.practice ? 'Take your shot' : r.message);
    this.ui.toggle('shoot', m.canShoot && !aiTurn); this.ui.toggle('confirm', m.state === 'BALL_IN_HAND' && !aiTurn);
    this.ui.text('aim', `${Math.round((this.cue.angle * 180 / Math.PI + 360) % 360)}°`);
    this.ui.text('debug', this.debug.update(this.debugOn, m) + (this.debugOn ? '\n' + this.ai.info : ''));
  }
  private result() {
    const m = this.match, w = m.rules.winner!, t = Math.round(m.time);
    const row = (label: string, f: (s: Match['stats'][number]) => string | number) => `<tr><th>${label}</th>${m.stats.map((s) => `<td>${f(s)}</td>`).join('')}</tr>`;
    this.go('result');
    this.ui.html('winner', `<p>Winner: ${this.playerName(w)}<br>Loser: ${this.playerName(1 - w)}<br>${m.rules.message}. Time ${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}</p>
      <table><tr><th></th><th>${this.playerName(0)}</th><th>${this.playerName(1)}</th></tr>${row('Shots', (s) => s.shots)}${row('Balls potted', (s) => s.potted)}${row('Fouls', (s) => s.fouls)}${row('Accuracy', (s) => (s.shots ? Math.round(s.hits / s.shots * 100) : 0) + '%')}</table>`);
  }
  private playerName(i: number) { return i === 0 ? this.state.name || 'Player 1' : this.state.mode === 'play' ? `AI (${this.ai.level})` : 'Player 2'; }

  private go(screen: Screen) {
    this.state.screen = screen;
    if (screen === 'pause' || screen === 'handoff') this.match.pause(); else if (screen === 'hud') this.match.resume();
    if (screen === 'menu') { this.job++; this.thinking = false; this.cue.cancel(); }
    this.cue.setVisible(screen === 'hud' || screen === 'pause');
    this.ui.show(this.state, this.cue.power); showSpin(this.spin.side, this.spin.top);
  }
  private action(a: string) {
    if (a === 'play') this.go('difficulty');
    else if (a === 'easy' || a === 'medium' || a === 'hard') { this.ai.level = a as Level; this.newMatch('play'); }
    else if (a === 'practice' || a === 'local' || a === 'tutorial') this.newMatch(a);
    else if (a === 'rematch') this.newMatch(this.state.mode);
    else if (a === 'resume') this.go('hud');
    else if (a === 'shoot') { if (this.human) this.shoot(); }
    else if (a === 'confirm') this.match.confirmPlacement();
    else if (a === 'rack') { if (!this.cue.busy) this.match.reset(); }
    else if (a === 'move') { if (!this.cue.busy) this.match.takeCue(); }
    else if (a === 'debug') this.debugOn = !this.debugOn;
    else if (a === 'quality') { this.state.quality = this.state.quality === 'high' ? 'low' : 'high'; this.view.setQuality(this.state.quality); this.go('settings'); }
    else this.go(a as Screen);
  }
  private input(id: string, v: string) {
    if (id === 'power' && this.human) { this.cue.power = Number(v) / 100; this.ui.text('pv', v + '%'); this.lesson('power'); }
    if (id === 'name') { this.state.name = clean(v); try { localStorage.setItem('rc.name', this.state.name); } catch { /* storage blocked */ } }
  }
  private key(e: KeyboardEvent) {
    const s = this.state.screen;
    if (e.key === 'Escape' && (s === 'hud' || s === 'pause')) return this.go(s === 'hud' ? 'pause' : 'hud');
    if (s !== 'hud' || !this.human) return;
    const turn = { ArrowLeft: -1, ArrowRight: 1 }[e.key], power = { ArrowUp: 1, ArrowDown: -1 }[e.key];
    if (e.code === 'Space') this.shoot();
    else if (turn && this.match.canShoot) { this.cue.angle += turn * (e.shiftKey ? 0.002 : 0.02); this.lesson('aim'); }
    else if (power) {
      this.cue.power = Math.max(0, Math.min(1, this.cue.power + power * 0.05));
      const el = this.root.querySelector<HTMLInputElement>('#power'); if (el) el.value = String(this.cue.power * 100);
      this.ui.text('pv', Math.round(this.cue.power * 100) + '%'); this.lesson('power');
    } else return;
    e.preventDefault();
  }
}
