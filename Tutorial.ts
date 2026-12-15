export interface Step { text: string; balls: [number, number, number][]; done: (e: string, potted: number[], top: number) => boolean }
const simple: Step['balls'] = [[0, -0.3, 0], [1, 0.5, 0.25]];
export const STEPS: Step[] = [
  { text: 'Aim: drag on the cloth (or use ← →)', balls: simple, done: (e) => e === 'aim' },
  { text: 'Power: move the power slider', balls: simple, done: (e) => e === 'power' },
  { text: 'Press Shoot', balls: simple, done: (e) => e === 'rest' },
  { text: 'Pot the ball: aim until the gold line reaches a pocket', balls: [[0, 0.6, 0.15], [1, 1.1, 0.48]], done: (_, p) => p.includes(1) },
  { text: '1–7 are solids, 9–15 stripes. Pot the striped 11', balls: [[0, 0.4, 0.1], [3, -0.9, -0.4], [11, 0.95, 0.45]], done: (_, p) => p.includes(11) },
  { text: 'Spin: drag the dot on the ball to the bottom, then shoot', balls: [[0, -0.3, 0], [1, 0.3, 0]], done: (e, _, top) => e === 'rest' && top < -0.3 },
];
