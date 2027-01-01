# Weekend strategy tracker

The strategy section at /betting/weekend#strategies starts with GW16 on 15 December 2026. Historical figures in the Backtest tab are fixed at GW15. Do not count them as prospective results. The reviewed paper ledger still requires its own checks. The simulations never place real bets.

## Capture and scoring

- The Tuesday cloud worker collects named 1X2 prices from the OddsDerby UK match page. It can fall back to the Football-Data coupon for the William Hill reference only, then OddsDriver as an optional last resort. OddsDriver rows must be from the exact EPL fixture and kickoff, have a current decimal (not opening) price in each named H/D/A column, be marked fresh within the provider’s last-half-hour convention, and have a consistent book margin. Stale, missing or ambiguous William Hill rows remain unpriced; any comparison panel must be from the same page and capture, using only the existing named-book allowlist. Each quote includes its source and retrieval time. These are comparison prices with no guarantee of execution. Capture once. If no verified price is available, show the missing observation and do not backfill from later prices.
- Both teams need four relevant venue matches. The research line is the frozen 24-match + Venue8 candidate. For the 80/20 line use 80% normalized inverse prices and 20% independent team-form probabilities. For the third line multiply the normalized draw chance by 1.10 and normalize all three again.
- For each strategy, maximize probability × decimal odds − 1 in home, draw, away order. A return of at least 5% triggers a one-unit simulation. Other outcomes pass. Treat returns as estimates. This differs from the percentage point display on the fixture cards.
- Keep data/forward-trial.json entries and results append-only. Results require the same clubs and kick-off, completed score, and a single matching record. Use the original price for profit. Average Football-Data closing prices are reported separately where available. Postponements and mismatches require review. Count all scored probabilities including passes in the matched Brier comparison. ROI uses settled stakes only.
- GW16 was seeded from data/weekend-2026-12-19-2026-12-15-snapshots.json with William Hill prices collected by scripts/weekly/forward_prices.py at 12:55 GMT. Research qualified four times, both alternatives passed every match.

## Best prices

The default view now shows the 80/20 model using best gross prices. Switch to William Hill to see the original trial. Changing the view leaves model probabilities fixed. Use the original normalized William Hill probabilities for the draw and form models and for Brier comparisons. Never combine best prices to infer the market.

The separate data/forward-best.json file is append-only. It stores the eligible bookmakers, the highest decimal price for each outcome, provider, observation time and simulated decisions. All bookmaker lines for a fixture must come from one pre-match capture. At least two named books including William Hill are required. Reject ambiguous, malformed and incomplete lines. Prefer William Hill for tied prices, then the listed providers in fixed order with Betfair last. All returns are gross of potential fees. Betfair terms and commission are unverified.

Both views share the same settlement results and closing averages from data/forward-trial.json. Score each with its own frozen selection and odds. Never add their stakes or net returns together. Each outcome competes for a single pick per strategy, per fixture, per price view. Missing comparison coverage stays missing.

GW16 uses the unchanged 12:55 GMT forecasts and a separate panel observed at 13:15 GMT on 15 December 2026. All 10 fixtures have 12 named books. The simulation recorded eight research picks, two blend picks and five draw-adjusted picks. From the next weekly refresh both price views use the same capture. No historical replay or original trial entry was modified.

## Model and maintenance

The team form coefficients are fixed for 2026/27, trained on 2019/20 through 2025/26. Team histories advance on completed data only. The original GW15 analysis archive contains games.csv for the offline exporter scripts/export_forward_form.py. Never run the seed exporter over newer state. The online implementation reproduced the Python forecasts through GW16 to floating point precision. Missing xG pauses the blend pending repair. Before resuming, replay all missing completed matches with validated xG in chronological order and verify the new cursor. Do not invent missed entries.

The same scheduled worker publishes all three data files together with the existing archive. Both dispatch date validators now cover August 2026 through June 2027 with the existing recency check. The database date predicate was updated by the Supabase migration align_weekly_dispatch_dates_with_premier_league_2026_27. Do not enable a second schedule or extend into another season without review.

Run node scripts/test_strategies.mjs and python3 scripts/weekly/test_forward_prices.py alongside the existing worker tests. The tracker uses separate source prices from the dashboard’s manual comparison averages. Missing prices, incomplete form or fixture timing differences must remain visible in the weekly report.



## Research model baseline replacement — 1 January 2027

Mark approved replacing the research-only league home/away scoring baseline (15 prior league matches → 60) rather than running a parallel model. New captures use `v3_24_venue8_50_noppg_l60`; team history (24), Venue8, shrinkage, probability formula and minimum venue sample remain unchanged. All prior entries and the original GW19 unpriced trial remain immutable. The cumulative tracker therefore spans both versions; a later fixture forecast is not an official trial backfill. No change to 80/20, draw adjustment, five-percent threshold, stake, bookmaker rules or schedule.
