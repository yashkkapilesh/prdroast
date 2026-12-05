## What and why

<!-- What does this change, and what problem does it solve? -->

## Checklist

- [ ] `npm run lint` and `npm test` pass
- [ ] New or changed rules have tests for both "flags" and "does not flag"
- [ ] `node scripts/build-examples.js` re-run if scores or output changed (commit the diff)
- [ ] Engine changes stay browser-safe (no `node:` imports in `src/` outside `src/node/`)
- [ ] Roast templates critique the document, never the author
- [ ] README rubric / CHANGELOG updated if behaviour changed
