import type { ShotRecord } from '../physics/PhysicsWorld';
export type Group = 'solid' | 'stripe';
export const groupOf = (n: number): Group | null => n > 0 && n < 8 ? 'solid' : n > 8 ? 'stripe' : null;
export class RuleEngine {
  player = 0; groups: (Group | null)[] = [null, null]; breaking = true; winner: number | null = null; message = 'Break';
  /** onTable: ball numbers before the shot. */
  resolve(shot: ShotRecord, onTable: number[]) {
    const me = this.player, other = 1 - me, hit = shot.firstHit, mine = this.groups[me];
    const scratch = shot.pocketed.includes(0), eight = shot.pocketed.includes(8), objects = shot.pocketed.filter((n) => groupOf(n));
    const cleared = !!mine && !onTable.some((n) => groupOf(n) === mine);
    let foul = '';
    if (scratch) foul = 'Scratch';
    else if (hit === null) foul = 'No ball hit';
    else if (this.breaking) { if (!shot.pocketed.length && shot.railed.size < 4) foul = 'Illegal break'; }
    else if (cleared ? hit !== 8 : mine ? groupOf(hit) !== mine : hit === 8) foul = 'Wrong ball first';
    else if (!shot.pocketed.length && !shot.railAfter) foul = 'No rail after contact';

    const respot8 = eight && this.breaking;
    if (eight && !this.breaking) {
      this.winner = cleared && !foul ? me : other;
      this.message = this.winner === me ? 'Eight ball potted' : 'Eight ball lost the match';
      return { foul: !!foul, respot8 };
    }
    if (!this.breaking && !mine && !foul && objects.length) {
      this.groups[me] = groupOf(objects[0]); this.groups[other] = this.groups[me] === 'solid' ? 'stripe' : 'solid';
    }
    const again = !foul && (this.breaking ? objects.length > 0 : objects.some((n) => groupOf(n) === this.groups[me]));
    this.breaking = false;
    if (!again) this.player = other;
    this.message = foul ? `${foul}: ball in hand` : again ? 'Shoot again' : 'Turn over';
    return { foul: !!foul, respot8 };
  }
}
