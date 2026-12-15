# Weekend strategy tracker

The strategy section at /betting/weekend#strategies starts with GW16 on 15 December 2026. Historical figures in the Backtest tab are fixed at GW15. Do not count them as prospective results. The reviewed paper ledger still requires its own checks. The simulations never place real bets.

## Capture and scoring

- The existing Tuesday cloud worker reads William Hill home, draw and away decimal prices from a single fixture snapshot using the Football-Data coupon when available or the OddsDerby public UK match page. Each quote includes its source and retrieval time. These are comparison prices with no guarantee of execution. Capture once. If no verified price is available, show the missing observation and do not backfill from later prices.
- Both teams need four relevant venue matches. The research line is the frozen 24-match + Venue8 candidate. For the 80/20 line use 80% normalized inverse prices and 20% independent team-form probabilities. For the third line multiply the normalized draw chance by 1.10 and normalize all three again.
- For each strategy, maximize probability × decimal odds − 1 in home, draw, away order. A return of at least 5% triggers a one-unit simulation. Other outcomes pass. Treat returns as estimates. This differs from the percentage point display on the fixture cards.
- Keep data/forward-trial.json entries and results append-only. Results require the same clubs and kick-off, completed score, and a single matching record. Use the original price for profit. Average Football-Data closing prices are reported separately where available. Postponements and mismatches require review. Count all scored probabilities including passes in the matched Brier comparison. ROI uses settled stakes only.
- GW16 was seeded from data/weekend-2026-12-19-2026-12-15-snapshots.json with William Hill prices collected by scripts/weekly/forward_prices.py at 12:55 GMT. Research qualified four times, both alternatives passed every match.

## Model and maintenance

The team form coefficients are fixed for 2026/27, trained on 2019/20 through 2025/26. Team histories advance on completed data only. The original GW15 analysis archive contains games.csv for the offline exporter scripts/export_forward_form.py. Never run the seed exporter over newer state. The online implementation reproduced the Python forecasts through GW16 to floating point precision. Missing xG pauses the blend pending repair. Before resuming, replay all missing completed matches with validated xG in chronological order and verify the new cursor. Do not invent missed entries.

The same scheduled worker publishes the two data files together with the existing archive. Both dispatch date validators now cover August 2026 through June 2027 with the existing recency check. The database date predicate was updated by the Supabase migration align_weekly_dispatch_dates_with_premier_league_2026_27. Do not enable a second schedule or extend into another season without review.

Run node scripts/test_strategies.mjs and python3 scripts/weekly/test_forward_prices.py alongside the existing worker tests. The tracker uses separate source prices from the dashboard’s manual comparison averages. Missing prices, incomplete form or fixture timing differences must remain visible in the weekly report.
