// SARIF 2.1.0 output for GitHub code scanning and other SARIF viewers.
import { DIMENSIONS } from '../rules/index.js';

/**
 * Render one or more reports as a SARIF log.
 * @param {import('../index.js').Report[]} reports
 * @returns {object}
 */
export function renderSarif(reports) {
  const rules = DIMENSIONS.flatMap((d) =>
    d.checks.map((c) => ({
      id: c.id,
      name: c.label.replace(/[^A-Za-z0-9]+/g, ''),
      shortDescription: { text: `${d.name}: ${c.label}` },
      fullDescription: { text: c.rule },
      help: { text: c.fix + (c.example ? `\nExample: ${c.example}` : '') },
      properties: { dimension: d.id, weight: d.weight, points: c.points },
    }))
  );
  const index = new Map(rules.map((r, i) => [r.id, i]));
  const results = reports.flatMap((r) =>
    r.findings.map((f) => ({
      ruleId: f.ruleId,
      ruleIndex: index.get(f.ruleId) ?? 0,
      level: f.severity ?? 'warning',
      message: { text: f.message + (f.rewrite ? ` Suggested rewrite: ${f.rewrite}` : '') },
      locations: [
        {
          physicalLocation: {
            artifactLocation: { uri: r.file.replace(/\\/g, '/') },
            region: { startLine: f.line ?? 1 },
          },
        },
      ],
      properties: { dimension: f.dimension, evidence: f.evidence ?? undefined, documentLevel: f.line === null },
    }))
  );
  return {
    $schema: 'https://json.schemastore.org/sarif-2.1.0.json',
    version: '2.1.0',
    runs: [
      {
        tool: {
          driver: {
            name: 'prdroast',
            version: reports[0]?.version ?? '0.1.0',
            informationUri: 'https://github.com/yashkkapilesh/prdroast',
            rules,
          },
        },
        results,
        properties: { scores: reports.map((r) => ({ file: r.file, score: r.score, grade: r.grade })) },
      },
    ],
  };
}
