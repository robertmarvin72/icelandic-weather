# #493 akranes-network — offline measurement

Re-runnable, no network. Computes, from the real production resolver
(never hand-typed):

```bash
node docs/ai/tasks/ticket-493/akranes-network/evidence/measure/measure.mjs
```

All 24 Akranes directions (`resolveAkranesNetworkOptions`/
`resolveAkranesNetworkGeometry`): offered/default/length/points/
chainage/largest gap, and which approach junction (J1 via the
Hvalfjarðargöng tunnel mouth, J2 via Norðan Akrafjalls) won for each.

Output: `measure-output.json` (one file, folder not named `coverage/`
per the repo's own `.gitignore` collision — same lesson as the
west-coverage/borgarnes-network rounds' own evidence).

See `cc-report.md` (task root) for the narrative summary of these
figures, including the independent gap re-measurement for J1/J2
against the real tier-2 dataset (`gen/gen-akranes-region.mjs`'s own
console output).

## M1 correction (approved-prompt-v2.md)

This script's own output now also prints a dedicated "M1 before/after"
section: the 6 J1-winning directions' own round-1 (buggy) lengths next
to this round's corrected lengths (+32.2 m forward / +64.4 m reverse —
see `../gen/README.md` for the root cause). The other 18 directions
(J2-only) are unaffected, confirmed byte-identical to round 1's own
figures above.


## Codex takeover verification (2026-12-05)

Run `node docs/ai/tasks/ticket-493/akranes-network/evidence/measure/verify-j1.mjs`.
This reconstructs the old J1 vertex/version in an in-memory module; it does
not mutate production. Six failing old compositions, 34 passing fixed
compositions, 28 complete J2 geometry JSON outputs unchanged. See
verify-j1-output.json for exact lengths and measured slice gaps. This is
post-fix reproduction, not a claim of a historical pre-fix test execution.
