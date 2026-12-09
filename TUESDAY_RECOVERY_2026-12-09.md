# Tuesday recovery — 9 December 2026

The failed 8 December update is recovered under the same date key and sole Tuesday automation. [GW15 weekend report](WEEKEND_2026-12-12.md) and [live page](https://pl-data.colly.me.uk/betting/weekend) cover 12–14 December.

## Actual outcome

- Imported 20 reconciled GW13/GW14 results, 800 native player rows, 800 lineup rows, 49 goals, 1,356 official FPL rows and 20 historical-odds records. Totals: 140 matches, 5,600 native rows/lineups, 385 goals, 9,267 FPL rows and 140 historical-odds records.
- Four new FPL identities verified by permanent official FPL code = native FotMob Opta ID. Two existing canonical players preserved; two players, four season rows and four verified source mappings added. [Evidence and guarded SQL](data/tuesday-recovery-2026-12-09-identities.json).
- Approved feature/form/venue-eight caches contain 280 current-season team rows each and exactly match their live definitions (zero differences).
- Ten GW15 snapshots frozen 16:09:52 GMT, before kickoff. Original 79 ledger events unchanged; ten provisional watches bring the ledger to 89. Zero selections, stakes or settlements.
- Ten future fixtures now have 9 December 16:12:29 GMT comparison prices and appended news. All original news and all 110 snapshots preserved.

## Failure and fix

Original run 48024943534 failed before import: old FotMob /api/data/leagues endpoint HTTP 401. Public league/match pages return HTTP 200 with embedded native __NEXT_DATA__. The reader now validates those public records and rejects wrong league, season or match identity. Score, team, date and permanent player-ID guards remain; no authentication bypass or relaxed matching.

Source fix d754087df2a10bb02560d36a5798cdd52ad44ea0 triggered [Actions run 48345184498](https://github.com/MarkColonel80/PL-Results-Project/actions/runs/48345184498). Worker publication 44348589b425de7bb546db65e0f368191cc58270 has a complete durable receipt: authenticated HTTP 200 / anonymous HTTP 401 at 16:11:21 GMT. Full worker evidence: artifact 16305287689, digest sha256:33a1b183392f72f918a430415aad163b074919545497946e8d4c47daeed3e74b, expiry 2027-03-09T16:08:22Z. Permanent [source preflight manifest](data/tuesday-recovery-2026-12-09-source-manifest.json): 707 URL/time/SHA256 entries.

## Honest forecast review

100 previously published fixtures checked; 85 eligible frozen model forecasts. GW13: ten forecasts, research/current Brier 0.560252/0.605116, 6/10 favoured outcomes correct each; no frozen market prices. GW14 has no saved forecasts: no retrospective forecasts or decisions created.

All 85 model forecasts: Brier 0.629621 research, 0.647083 current. Market quotes exist for 75; paired research/current/market Brier is 0.638871/0.652679/0.636372. Market remains slightly better on the comparable sample. [Rows/metrics](data/weekend-2026-12-09-frozen-score-review.json).

## Dependencies and checks

New moderate Next.js advisories affect 15.5.28: [SVG rejection bypass](https://github.com/advisories/GHSA-7qx7-33qx-rqx2), [Edge header cookie exposure](https://github.com/advisories/GHSA-f3mh-rxg3-f5g2), [forwarded-response disclosure](https://github.com/advisories/GHSA-pc58-hwjq-p385). Next and matching env/SWC packages patched to **15.5.29**. PostCSS/Sharp overrides and app/model logic unchanged.

Clean cloud lockfile installation, audit (zero vulnerabilities), Python source checks, seven Node suites, TypeScript and production build passed. Initial sandbox build lacked public Supabase configuration; rerun with the existing workflow's public configuration passed. Chromium passed against the real database: ten cards, 30 scorelines, all ten prices/news exact, updated scorecard, no errors or writes. The initial mobile check found a long market-source URL overflowing its card; adding text wrapping fixed it. Original frozen-browser kickoff/resume/minimum-history checks also passed. Final deployment evidence are in [verification JSON](data/tuesday-recovery-2026-12-09-verification.json).

## Preserved state and limitations

Previous fixtures/snapshots, GW1–12 match/native/FPL, frozen-v3 and public security hashes match before recovery. All new GW15 snapshots unchanged after quotes/news: 2e57cf90c8b90232f47a3766118cbe1c. No model, betting, identity thresholds or security rules changed. Sole Tuesday 09:00 Europe/London automation neither duplicated nor edited.

Understat serves “We will come back soon” with no native match data; no new mappings can be verified. Understat/Transfermarkt historical gaps remain. Current prices are cross-bookmaker comparisons, not verified executable quotes. Wednesday/Thursday Europe results, player minutes, weekend pressers and XIs require later review; all entries are watches with no stake.

All project work, execution, data changes and publication used connected cloud services/public sources. No Mac project checkout/runtime/build/credentials.

## Final production verification

Implementation [59d7839](https://github.com/MarkColonel80/PL-Results-Project/commit/59d7839001dfa2c2115cfb9f90e8dc168f358f34) reached READY on dpl_CPCtbJK1uqbABivmtWt7kossVSWk, assigned to pl-data.colly.me.uk. At **9 December 16:34:24 GMT**, the trusted production probe verified that exact commit with authenticated HTTP **200** and anonymous **401**. The completed-key rerun was readback-only: no imports, snapshot refresh or ledger changes. Evidence is Actions attempt 2, artifact 16306413765. All 14 published blobs matched the cloud-verified copies; every other remote file remained unchanged. The final follow-up commit records these receipts only.
