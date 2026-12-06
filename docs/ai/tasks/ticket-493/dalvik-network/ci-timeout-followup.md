# CI timeout follow-up — 2026-12-06

Owner reported a CI screenshot with Siglufjörður timeouts: the 54-direction matrix exceeded 120 seconds and the Bíldudalur case exceeded 5 seconds. Current checkout already has a 30-second limit for the latter; the screenshot therefore does not match that part of the current checkout. Hosted run SHA/logs have not been inspected.

The matrix previously accumulated every direction under one timeout and CI had no explicit worker bound. This is an observed timeout structure, not proof of a hosted hardware bottleneck.

Scoped fix: turn the 54-direction matrix into 54 parameterized cases and the two Bíldudalur directions into two cases. Preserve all route/point/seam/100 km assertions and existing timeout values. Existing frontend/backend parity still asserts exactly 54 directions. Bound CI coverage to two workers. No runtime, dataset, dependency or Node-action changes.

Validation: focused Siglufjörður coverage 62/62 PASS, 110.16 seconds; lint and diff check PASS. Full coverage with the exact updated CI command (`npm run test:coverage -- --maxWorkers=2`): 4497/4497 tests in 273/273 files PASS, 620.42 seconds, exit 0, first run. Test count increases by 54 because the 54-direction case becomes 54 cases (+53) and the Bíldudalur case becomes two (+1); coverage assertions are preserved. Utility coverage remains 76.92% statements / 66.21% branches / 92.85% functions / 81.45% lines. No hosted CI success claimed. No commit, stage, push, deploy or GitHub write.
