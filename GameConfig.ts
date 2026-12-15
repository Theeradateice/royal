export const TABLE = { halfX: 1.27, halfZ: 0.635, cushion: 0.05, cornerR: 0.068, sideR: 0.062 };
export const BALL = { radius: 0.028575, mass: 0.17 };
export const POCKETS = [-1, 1].flatMap((sz) => [-1, 0, 1].map((sx) => ({
  x: sx * (TABLE.halfX + 0.02), z: sz * (TABLE.halfZ + (sx ? 0.02 : 0.045)), r: sx ? TABLE.cornerR : TABLE.sideR })));
