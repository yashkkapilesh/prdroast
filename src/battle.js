// Battle mode: compare 2+ PRDs head-to-head, dimension by dimension.

/**
 * @typedef {Object} BattleRow
 * @property {string} id
 * @property {string} name
 * @property {string} short
 * @property {number[]} scores     one per contender, in input order
 * @property {number|null} winner  index of the winner, null on a tie
 *
 * @typedef {Object} Battle
 * @property {{file: string, title: string, score: number, grade: string, verdict: string, wins: number}[]} contenders
 * @property {BattleRow[]} rows
 * @property {number|null} winner  overall winner index, null on a tie
 * @property {string} summary
 */

/**
 * Compare analyses head-to-head.
 * @param {import('./score.js').Analysis[]} analyses
 * @returns {Battle}
 */
export function battle(analyses) {
  if (analyses.length < 2) throw new Error('battle needs at least 2 documents');
  const contenders = analyses.map((a) => ({ file: a.file, title: a.title, score: a.score, grade: a.grade, verdict: a.verdict, wins: 0 }));
  /** @type {BattleRow[]} */
  const rows = analyses[0].dimensions.map((d, i) => {
    const scores = analyses.map((a) => a.dimensions[i].score);
    const max = Math.max(...scores);
    const leaders = scores.map((s, j) => (s === max ? j : -1)).filter((j) => j >= 0);
    const winner = leaders.length === 1 ? leaders[0] : null;
    if (winner !== null) contenders[winner].wins++;
    return { id: d.id, name: d.name, short: d.short, scores, winner };
  });
  const best = Math.max(...contenders.map((c) => c.score));
  const top = contenders.map((c, j) => (c.score === best ? j : -1)).filter((j) => j >= 0);
  let winner = top.length === 1 ? top[0] : null;
  if (winner === null) {
    // Tie-break on dimension wins.
    const w = Math.max(...top.map((j) => contenders[j].wins));
    const byWins = top.filter((j) => contenders[j].wins === w);
    winner = byWins.length === 1 ? byWins[0] : null;
  }
  const summary =
    winner === null
      ? `Dead heat at ${best}/100.`
      : `${contenders[winner].title} wins with ${contenders[winner].score}/100, taking ${contenders[winner].wins} of ${rows.length} dimensions.`;
  return { contenders, rows, winner, summary };
}
