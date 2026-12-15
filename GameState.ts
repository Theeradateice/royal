export type Mode = 'play' | 'practice' | 'local' | 'tutorial';
export type Screen = 'loading' | 'menu' | 'hud' | 'pause' | 'shop' | 'profile' | 'settings' | 'result' | 'difficulty' | 'handoff';
export type Quality = 'low' | 'high';
export interface GameState { screen: Screen; mode: Mode; quality: Quality; name: string; }
