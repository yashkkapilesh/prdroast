// Rubric registry. Order here is the order dimensions appear in every output.
// To add a dimension: create a module exporting a Dimension and add it below.
// To add a check: append it to the `checks` array of the relevant dimension.
import problem from './problem.js';
import evidence from './evidence.js';
import persona from './persona.js';
import metrics from './metrics.js';
import scope from './scope.js';
import testability from './testability.js';
import edge from './edge-cases.js';
import risks from './risks.js';
import rollout from './rollout.js';
import questions from './questions.js';
import readability from './readability.js';
import slop from './slop.js';

/** @type {import('./helpers.js').Dimension[]} */
export const DIMENSIONS = [problem, evidence, persona, metrics, scope, testability, edge, risks, rollout, questions, readability, slop];

/** @returns {import('./helpers.js').Check[]} */
export function allChecks() {
  return DIMENSIONS.flatMap((d) => d.checks);
}
