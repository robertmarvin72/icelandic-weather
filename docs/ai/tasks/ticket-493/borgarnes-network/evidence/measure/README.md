# #493 borgarnes-network — offline measurement

Re-runnable, no network. Computes, from the real production resolvers
(never hand-typed):

```bash
node docs/ai/tasks/ticket-493/borgarnes-network/evidence/measure/measure.mjs
```

- all 10 Borgarnes↔ring-place directions (`resolveBorgarnesRingOptions`/
  `resolveBorgarnesRingGeometry`): offered/default/length/points/
  chainage/largest gap
- all 12 Borgarnes↔Westfjords directions (`resolveMixedRingWestfjordsOptions`/
  `resolveMixedRingWestfjordsGeometry`), same shape
- the Reykjavík→Borgarnes before/after comparison (legacy fixed routeId
  vs the new general resolver), per IdButur
- `WINTER_ROUTE_DIRECT_PAIRS` after P4 (one entry removed)

Output: `measure-output.json` (one file, folder not named `coverage/`
per the repo's own `.gitignore` collision — see west-coverage's own
evidence for the same lesson).

See `cc-report.md` (task root) for the narrative summary of these
figures, including the Reykjavík→Borgarnes before/after finding.
