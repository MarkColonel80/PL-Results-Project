# Weekly review — 2026-12-31

All fixtures in official GW18 have been verified complete. Frozen forecasts and recorded paper decisions were reviewed before imports.

- Hull City 0–5 Leeds United
- Tottenham Hotspur 1–1 Brighton & Hove Albion
- Everton 0–0 Manchester City
- Coventry City 1–3 Brentford
- Crystal Palace 0–2 AFC Bournemouth
- Fulham 1–2 Arsenal
- Manchester United 2–0 Sunderland
- Newcastle United 2–2 Nottingham Forest
- Aston Villa 2–5 Liverpool
- Ipswich Town 0–4 Chelsea

## Scorecard

{
  "round": {
    "research": {
      "n": 10,
      "brier": 0.5250840746358512,
      "log_loss": 0.9013247299595688,
      "accuracy": 0.7
    },
    "current": {
      "n": 10,
      "brier": 0.5608047756697914,
      "log_loss": 0.949205215049562,
      "accuracy": 0.6
    },
    "market": {
      "n": 10,
      "brier": 0.4951700179030375,
      "log_loss": 0.8569539647272435,
      "accuracy": 0.7
    }
  },
  "cumulative": {
    "research": {
      "n": 125,
      "brier": 0.6154698309932197,
      "log_loss": 1.0243996405702218,
      "accuracy": 0.464
    },
    "current": {
      "n": 125,
      "brier": 0.6291710569642276,
      "log_loss": 1.0422209894589256,
      "accuracy": 0.464
    },
    "market": {
      "n": 115,
      "brier": 0.6128727359325026,
      "log_loss": 1.018645740432296,
      "accuracy": 0.5217391304347826
    }
  },
  "paper": {
    "selections": 0,
    "settled": 0,
    "pending": 0,
    "wins": 0,
    "staked": 0,
    "settledStake": 0,
    "profit": 0,
    "roi": null
  }
}

## Next official round

- 2027-01-01T20:00:00+00:00 — Leeds United v Everton
- 2027-01-02T12:30:00+00:00 — Brighton & Hove Albion v Manchester United
- 2027-01-02T15:00:00+00:00 — Arsenal v Ipswich Town
- 2027-01-02T15:00:00+00:00 — Brentford v Crystal Palace
- 2027-01-02T15:00:00+00:00 — Liverpool v Coventry City
- 2027-01-02T15:00:00+00:00 — Nottingham Forest v Fulham
- 2027-01-02T15:00:00+00:00 — Sunderland v Hull City
- 2027-01-02T17:30:00+00:00 — AFC Bournemouth v Aston Villa
- 2027-01-03T14:00:00+00:00 — Chelsea v Newcastle United
- 2027-01-03T16:30:00+00:00 — Manchester City v Tottenham Hotspur

## Separate strategy simulations

{
  "williamHill": {
    "research": {
      "priced": 10,
      "qualified": 4,
      "bets": 4,
      "wins": 1,
      "profit": -0.5,
      "pending": 0,
      "roi": -0.125,
      "scored": 10,
      "brier": 0.534173936189005,
      "market": 0.5166167167472662
    },
    "blend": {
      "priced": 10,
      "qualified": 0,
      "bets": 0,
      "wins": 0,
      "profit": 0,
      "pending": 0,
      "roi": null,
      "scored": 10,
      "brier": 0.5131829529578863,
      "market": 0.5166167167472662
    },
    "draw": {
      "priced": 10,
      "qualified": 0,
      "bets": 0,
      "wins": 0,
      "profit": 0,
      "pending": 0,
      "roi": null,
      "scored": 10,
      "brier": 0.5192615923009007,
      "market": 0.5166167167472662
    }
  },
  "bestPricesBeforeFees": {
    "research": {
      "priced": 10,
      "qualified": 8,
      "bets": 8,
      "wins": 2,
      "profit": 0.6499999999999999,
      "pending": 0,
      "roi": 0.08124999999999999,
      "scored": 10,
      "brier": 0.534173936189005,
      "market": 0.5166167167472662
    },
    "blend": {
      "priced": 10,
      "qualified": 2,
      "bets": 2,
      "wins": 0,
      "profit": -2,
      "pending": 0,
      "roi": -1,
      "scored": 10,
      "brier": 0.5131829529578863,
      "market": 0.5166167167472662
    },
    "draw": {
      "priced": 10,
      "qualified": 5,
      "bets": 5,
      "wins": 0,
      "profit": -5,
      "pending": 0,
      "roi": -1,
      "scored": 10,
      "brier": 0.5192615923009007,
      "market": 0.5166167167472662
    }
  }
}

## Coverage gaps

- Leeds United v Everton: current comparison prices unavailable
- Brighton & Hove Albion v Manchester United: current comparison prices unavailable
- Arsenal v Ipswich Town: current comparison prices unavailable
- Brentford v Crystal Palace: current comparison prices unavailable
- Liverpool v Coventry City: current comparison prices unavailable
- Nottingham Forest v Fulham: current comparison prices unavailable
- Sunderland v Hull City: current comparison prices unavailable
- AFC Bournemouth v Aston Villa: current comparison prices unavailable
- Chelsea v Newcastle United: current comparison prices unavailable
- Manchester City v Tottenham Hotspur: current comparison prices unavailable
- Official club press conferences and confirmed XIs pending; FPL flags can lag announcements.
- Understat/Transfermarkt historical mapping backlogs not changed by weekly worker; unresolved identities remain excluded.
- European public schedules require official club/UEFA confirmation before any paper selection.
- Leeds United v Everton: optional William Hill comparison unavailable (OddsDerby: Missing or ambiguous William Hill benchmark; Football-Data: Coupon fixture missing or ambiguous; OddsDriver: HTTP 404)
- Brighton & Hove Albion v Manchester United: optional William Hill comparison unavailable (OddsDerby: Missing or ambiguous William Hill benchmark; Football-Data: Coupon fixture missing or ambiguous; OddsDriver: HTTP 404)
- Arsenal v Ipswich Town: optional William Hill comparison unavailable (OddsDerby: Missing or ambiguous William Hill benchmark; Football-Data: Coupon fixture missing or ambiguous; OddsDriver: HTTP 404)
- Brentford v Crystal Palace: optional William Hill comparison unavailable (OddsDerby: Missing or ambiguous William Hill benchmark; Football-Data: Coupon fixture missing or ambiguous; OddsDriver: HTTP 404)
- Liverpool v Coventry City: optional William Hill comparison unavailable (OddsDerby: Missing or ambiguous William Hill benchmark; Football-Data: Coupon fixture missing or ambiguous; OddsDriver: HTTP 404)
- Nottingham Forest v Fulham: optional William Hill comparison unavailable (OddsDerby: Missing or ambiguous William Hill benchmark; Football-Data: Coupon fixture missing or ambiguous; OddsDriver: HTTP 404)
- Sunderland v Hull City: optional William Hill comparison unavailable (OddsDerby: HTTP 404; Football-Data: Coupon fixture missing or ambiguous; OddsDriver: HTTP 404)
- AFC Bournemouth v Aston Villa: optional William Hill comparison unavailable (OddsDerby: Missing or ambiguous William Hill benchmark; Football-Data: Coupon fixture missing or ambiguous; OddsDriver: HTTP 404)
- Chelsea v Newcastle United: optional William Hill comparison unavailable (OddsDerby: Missing or ambiguous William Hill benchmark; Football-Data: Coupon fixture missing or ambiguous; OddsDriver: HTTP 404)
- Manchester City v Tottenham Hotspur: optional William Hill comparison unavailable (OddsDerby: Fixture mismatch; Football-Data: Coupon fixture missing or ambiguous; OddsDriver: HTTP 404)
- Leeds United v Everton — No verified William Hill prices at capture
- Brighton & Hove Albion v Manchester United — No verified William Hill prices at capture
- Arsenal v Ipswich Town — No verified William Hill prices at capture
- Brentford v Crystal Palace — No verified William Hill prices at capture
- Liverpool v Coventry City — No verified William Hill prices at capture
- Nottingham Forest v Fulham — No verified William Hill prices at capture
- Sunderland v Hull City — No verified William Hill prices at capture
- AFC Bournemouth v Aston Villa — No verified William Hill prices at capture
- Chelsea v Newcastle United — No verified William Hill prices at capture
- Manchester City v Tottenham Hotspur — No verified William Hill prices at capture
- Leeds United v Everton — No verified William Hill prices at capture
- Brighton & Hove Albion v Manchester United — No verified William Hill prices at capture
- Arsenal v Ipswich Town — No verified William Hill prices at capture
- Brentford v Crystal Palace — No verified William Hill prices at capture
- Liverpool v Coventry City — No verified William Hill prices at capture
- Nottingham Forest v Fulham — No verified William Hill prices at capture
- Sunderland v Hull City — No verified William Hill prices at capture
- AFC Bournemouth v Aston Villa — No verified William Hill prices at capture
- Chelsea v Newcastle United — No verified William Hill prices at capture
- Manchester City v Tottenham Hotspur — No verified William Hill prices at capture

No model, selection, staking or eligibility rules changed. New entries are provisional watches with no stake. Existing decisions and settlements remain append-only.
