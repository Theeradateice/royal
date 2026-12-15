import { BALL, TABLE } from '../../app/GameConfig';
const ROWS = [[1], [9, 2], [3, 8, 10], [11, 4, 12, 5], [6, 13, 14, 7, 15]];
export function rackPositions() {
  const d = BALL.radius * 2.002;
  return [{ n: 0, x: -TABLE.halfX / 2, z: 0 }, ...ROWS.flatMap((row, i) => row.map((n, j) => (
    { n, x: TABLE.halfX / 2 + i * d * Math.sqrt(3) / 2, z: (j - i / 2) * d })))];
}
