# #505 — owner decision: wait for a new seven-day window

## Decision, 2026-12-31

Owner explicitly approved pausing further attribution investigation and observing a NEW full seven-day period. This supersedes the immediate drilldown/capture recommendations as the current next step; retain their reports as history. #505 remains open/pending observation; completed decision-source-trace research stays CLOSED. No active implementation or additional probe.

## Fixed observation window

- GA4 property539052796 / EltumVedrid, previously verified Iceland/UTC timezone.
- Inclusive dates **January1–7,2027**: 2027-01-01T00:00:00Z <= session start < 2027-01-08T00:00:00Z.
- These are seven NEW complete days after this decision, not another reread of December22–28.
- Proposed reading date **January10,2027**, allowing about48hours after the window ends. This is a review target, not an automation/reminder or guaranteed processing-finality claim. If GA4 still labels data incomplete, record that.

## Same measurement, no new experiment

Standard Traffic acquisition report → Session source / medium, Sessions, All Users, exact fixed dates. No Exploration/Library/report customization/settings changes. Record total sessions and all relevant source rows: decision_recommendation / (not set), homepage / (not set), other internal labels if present; standalone(not set) separately. Compare counts AND proportions with old-window baseline44 total,4 decision_recommendation,1 homepage,14 standalone(not set). Different traffic volume/campaign mix may affect comparisons; no causal claim or historical repair inferred. Dec22–28 rows can remain unchanged forever and do not measure new collection.

If a label is absent, inspect/report the complete available rows or exact filter before recording zero; don't mistake first-page absence for zero. With very low traffic, mark the evidence inconclusive rather than automatically extend/close the task. If labels persist, propose ONE bounded next check using prior research; no automatic new rename/config change or indefinite waiting cycle. If labels disappear, report observed improvement with sample size and limits, not proof of causality.

## Traffic and authorization limits

Normal incoming traffic only. Owner mentioned a Facebook post/ad as a possible idea, but has NOT authorized creating/publishing a post, buying ads, spending money, using a tagged link or generating test GA4 events. None done/scheduled here. Any later campaign needs its own instruction; record dates/UTMs if it actually occurs so traffic mix is understood. No required advertising spend, no new collector probe, no production reload/checkout experiment or storage reset. Don't ask for credentials or change consent/config.

## State and work performed

Local documentation only (this note and CURRENT pointer note). No app code/test/settings/live GA4/production/GitHub/Git mutation or notification/reminder creation. No tests required for this decision note. Next action is owner-triggered January10 reading; another independently authorized task may proceed meanwhile. #475 remains owner-closed with its recorded limitations.
