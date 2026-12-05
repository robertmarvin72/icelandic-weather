# #493 — CI stability correction

2026-12-05 · Codex/Ripley, direct owner authorization; implementation and own review, no independent Jonesy approval.

## Cause and change

Owner screenshot: five failures in three files. Four matrix tests exceeded the default5000ms. Their assertions remain unchanged; only those four tests now have30000ms limits (three mixedRingWestfjordsRoute tests and one Akranes real-junction continuity test). No global timeout or production-routing change.

The road68 source contract expected SHA256930d4874254988bee782645171e3f26173f21bb4b6eb60fced4a0d8cb78e3f73 for retained faerdarkaflar-708.csv. Windows CRLF worktree matches it (88685bytes); Git's LF blob is87976bytes with SHA256ec480a107cefead9235ec5d513573d272f547abe3f0a145a13222d1e2dc7ac40, exactly CI's received value. This proves line-ending conversion, not changed source records. New .gitattributes pins only this CSV to text eol=crlf. Retained source file, recorded hash and dataset/geometry versions stay unchanged. The hash assertion is not weakened or normalized.

## Validation

- git -c core.autocrlf=false cat-file --filters HEAD:<CSV> produces the recorded CRLF SHA256. Uses the new worktree attributes with automatic Windows conversion disabled; no commit/index mutation. This verifies the checkout rule that addresses the Linux mismatch, not a claim of a completed Linux runner.
- npm run test:coverage: **265/265 files,4373/4373 tests pass**,84.86seconds. This includes all three failing files and the complete current suite. Utility coverage: statements76.92%,branches66.21%,functions92.85%,lines81.45%.
- npm run lint passes; git diff --check passes.

No build/browser rerun needed for test-timeout/checkout-only change. The screenshot's Node20 Actions deprecation warning is separate and remains unchanged; no toolchain migration included. Existing jsdom navigation messages appeared during the successful suite.

No live GitHub Actions rerun claimed; owner next commit/push will verify actual CI. No dependencies, source-data edits, production changes, commit/stage/push/deploy/GitHub writes. #493 remains open for coverage work; Drangsnes owner approval is preserved.
