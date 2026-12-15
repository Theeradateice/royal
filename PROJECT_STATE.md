# ROYAL CUE: state after PACK 3
## Architecture
- app/: GameApp (screens, input, loop), GameState, GameConfig (metres; table plane X/Z)
- core/Renderer: scene, camera fit, lights, quality, resize, picking
- game/: table/PoolTable, balls/{Ball,BallFactory,rack}, cue/Cue (model + first-contact guide)
- ui/UIManager: all screens
## Done
3D table with 6 pockets, 16 balls, cue, menu, loading, HUD, pause, profile name, quality setting.
## PACK 2 (done)
game/physics (fixed 1/120 s), game/rules/RuleEngine, game/Match (state machine, ball in hand), core/DebugOverlay (open with ?dev, then Settings).
Rules: illegal break, or any foul, gives ball in hand. 8 on the break is respotted. No called pocket.
PACK 3 hookup: match.shoot(angle, power, side, top), match.canShoot, match.placeCue(); Play mode is two humans until the AI exists.

## PACK 3 (done)
game/ai/{PoolAI (planner + debug text), CandidateGenerator, ShotEvaluator, DifficultyConfig}; physics/Prediction + cue/AimGuide; ui/components/SpinPad; game/Tutorial; stats in Match; modes vs AI / practice / local / tutorial. (Play is now vs AI.)
Limits: aim preview ignores spin and throw, one cushion reflection; Hard looks one shot ahead; AI strength and think time not benchmarked.
## Missing
Profile, XP, coins, shop, audio, saves (PACK 4; tutorial completion not saved yet); Poki, online (PACK 5).
PACK 4 hookup: Match.stats / rules.winner / time in GameApp.result(); PhysicsWorld needs collision events for sound.
## Commands
npm install / npm run dev / npm test / npm run build
