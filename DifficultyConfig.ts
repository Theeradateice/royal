export type Level = 'easy' | 'medium' | 'hard';
export const LEVELS = {
  easy: { candidates: 3, powers: [0.45], spins: [0], error: 0.022, position: false, safety: false, banks: false },
  medium: { candidates: 8, powers: [0.3, 0.5], spins: [0, -0.5], error: 0.007, position: false, safety: true, banks: false },
  hard: { candidates: 14, powers: [0.28, 0.45, 0.7], spins: [0, 0.6, -0.6], error: 0.0015, position: true, safety: true, banks: true },
};
