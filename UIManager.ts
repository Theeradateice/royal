import type { GameState, Mode } from '../app/GameState';
const MODES: Record<Mode, [string, string, string]> = {
  play: ['Vs AI', '', ''], practice: ['Practice', '', ''], local: ['Local 2 Players', '', ''], tutorial: ['Tutorial', '', ''] };
const btn = (action: string, label: string, cls = '') => `<button class="${cls}" data-action="${action}">${label}</button>`;
const panel = (title: string, body: string) => `<section class="panel"><h2>${title}</h2>${body}${btn('menu', 'Back to menu')}</section>`;

export class UIManager {
  constructor(private root: HTMLElement, onAction: (a: string) => void, onInput: (id: string, v: string) => void) {
    root.addEventListener('click', (e) => { const a = (e.target as HTMLElement).closest<HTMLElement>('[data-action]'); if (a) onAction(a.dataset.action!); });
    root.addEventListener('input', (e) => { const i = e.target as HTMLInputElement; onInput(i.id, i.value); });
  }
  loading(percent: number, text: string) {
    this.root.innerHTML = `<section class="panel"><h1>Royal Cue</h1><progress max="100" value="${percent}"></progress><p>${text}</p></section>`;
  }
  show(s: GameState, power: number) {
    const [title] = MODES[s.mode];
    const screens: Record<string, () => string> = {
      menu: () => `<nav class="menu"><h1>Royal Cue</h1>${btn('play', 'Play vs AI', 'primary')}${btn('practice', 'Practice')}${btn('local', 'Local 2 Players')}${btn('tutorial', 'Tutorial')}
        <div>${btn('shop', 'Shop')}${btn('profile', 'Profile')}${btn('settings', 'Settings')}</div></nav>`,
      hud: () => `<header><div class="player" id="p0"></div><div class="status">${title}<small id="msg"></small></div><div class="player" id="p1"></div>${btn('pause', 'Pause')}</header>
        <footer><label>Power <output id="pv">${Math.round(power * 100)}%</output><input id="power" type="range" max="100" value="${power * 100}"></label>
        <div id="spin" role="slider" aria-label="Cue ball spin"><i></i></div>
        <span>Aim <output id="aim"></output></span>${btn('shoot', 'Shoot', 'primary')}${btn('confirm', 'Place ball here', 'primary')}${s.mode === 'practice' ? btn('rack', 'Re-rack') + btn('move', 'Move cue ball') : ''}${s.mode === 'tutorial' ? btn('menu', 'Skip tutorial') : ''}</footer><pre id="debug"></pre>`,
      result: () => `<section class="panel"><h2>Match over</h2><div id="winner"></div>${btn('rematch', 'Rematch', 'primary')}${btn('menu', 'Main menu')}</section>`,
      difficulty: () => panel('Choose the opponent', btn('easy', 'Easy') + btn('medium', 'Medium', 'primary') + btn('hard', 'Hard')),
      handoff: () => `<section class="panel"><h2 id="who"></h2><p>Pass the device, then continue.</p>${btn('resume', 'Ready', 'primary')}</section>`,
      pause: () => `<section class="panel"><h2>Paused</h2>${btn('resume', 'Resume', 'primary')}${btn('menu', 'Main menu')}</section>`,
      shop: () => panel('Shop', '<p>Cues and tables open in Pack 4. There is nothing to buy yet.</p>'),
      profile: () => panel('Profile', `<label>Player name<input id="name" maxlength="14" value="${s.name}"></label>`),
      settings: () => panel('Settings', `<p>Graphics quality: ${s.quality}</p>${btn('quality', 'Switch quality')}${location.search.includes('dev') ? btn('debug', 'Developer: toggle debug') : ''}`),
    };
    this.root.innerHTML = screens[s.screen]();
  }
  text(id: string, value: string) { const el = this.root.querySelector('#' + id); if (el && el.textContent !== value) el.textContent = value; }
  html(id: string, value: string) { const el = this.root.querySelector('#' + id); if (el) el.innerHTML = value; }
  toggle(action: string, visible: boolean) { const el = this.root.querySelector<HTMLElement>(`footer [data-action="${action}"]`); if (el) el.hidden = !visible; }
}
