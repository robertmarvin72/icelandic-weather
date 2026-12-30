# #505 — seven-day acquisition check, 2026-12-30

Read-only GA4 UI check by Ripley. Property 539052796, same account/property as production-verification.md. Traffic acquisition → Session source / medium; Sessions; All Users; comparisons disabled; custom dates December 22–28, 2026 inclusive (Iceland/UTC per previously verified property timezone). UI says “This report uses mostly complete data.” All eight rows visible within the ten-row page. No code, GA4 configuration, saved report customization, deployment or Git mutations. Only temporary report date/dimension selections changed. No raw identifiers exported.

| Session source / medium | Sessions |
| --- | ---: |
| (not set) | 14 |
| (direct) / (none) | 13 |
| google / organic | 8 |
| decision_recommendation / (not set) | 4 |
| facebook.com / referral | 2 |
| homepage / (not set) | 1 |
| l.facebook.com / referral | 1 |
| m.facebook.com / referral | 1 |
| Total | 44 |

The two specifically monitored internal UI labels persist: 5/44 sessions (11.36%). Standalone (not set) is separate: 14/44 (31.82%). Do not count that as proof of the same cause. No other internal UI label is visible in this complete eight-row table. Small sample; no before/after reduction or causality inferred. No historical attribution repair claimed.

## Closure assessment

NOT ready to close as resolved. The production payload check remains PASS for the single December 21 request (ui_source present, source absent), but the prespecified acquisition observation does not establish the fix solved attribution. December 31 was the preferred processing-buffer review date; this December 30 reading is provisional and cannot establish why the rows persist. Possibilities such as old clients, other domains, attribution carryover or a remaining source sender are hypotheses only.

Next bounded step: recheck the identical dates/dimension on or after December 31, then, if these labels persist, trace one affected source path/domain/version with read-only evidence before proposing changes. Do not rename another parameter, change GA4 settings or declare the existing code broken solely from these rows. No additional live collection probe was generated in this check. #505 stays open; no issue mutation performed.
