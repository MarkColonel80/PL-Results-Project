# Weekly review — 2026-12-22

All fixtures in official GW16 have been verified complete. Frozen forecasts and recorded paper decisions were reviewed before imports.

- Brentford 1–4 Newcastle United
- AFC Bournemouth 1–1 Coventry City
- Leeds United 3–0 Fulham
- Manchester City 2–1 Hull City
- Liverpool 2–1 Tottenham Hotspur
- Brighton & Hove Albion 4–0 Ipswich Town
- Nottingham Forest 2–1 Everton
- Sunderland 2–2 Crystal Palace
- Arsenal 3–2 Manchester United
- Chelsea 0–2 Aston Villa

## Scorecard

{
  "round": {
    "research": {
      "n": 10,
      "brier": 0.5341739361890049,
      "log_loss": 0.9021211162870607,
      "accuracy": 0.7
    },
    "current": {
      "n": 10,
      "brier": 0.5419620681956473,
      "log_loss": 0.9065494595373724,
      "accuracy": 0.7
    },
    "market": {
      "n": 10,
      "brier": 0.5076758027027292,
      "log_loss": 0.8618610835904208,
      "accuracy": 0.6
    }
  },
  "cumulative": {
    "research": {
      "n": 105,
      "brier": 0.6204954877851642,
      "log_loss": 1.0313442080581832,
      "accuracy": 0.4380952380952381
    },
    "current": {
      "n": 105,
      "brier": 0.6332114242533444,
      "log_loss": 1.0476627437948784,
      "accuracy": 0.45714285714285713
    },
    "market": {
      "n": 95,
      "brier": 0.6214901753120297,
      "log_loss": 1.0314226186963824,
      "accuracy": 0.49473684210526314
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

- 2026-12-26T17:30:00+00:00 — Hull City v Liverpool
- 2026-12-26T12:30:00+00:00 — Aston Villa v Leeds United
- 2026-12-26T15:00:00+00:00 — Everton v Sunderland
- 2026-12-26T15:00:00+00:00 — Fulham v Brighton & Hove Albion
- 2026-12-26T15:00:00+00:00 — Ipswich Town v Brentford
- 2026-12-26T15:00:00+00:00 — Tottenham Hotspur v AFC Bournemouth
- 2026-12-26T20:00:00+00:00 — Newcastle United v Manchester City
- 2026-12-27T14:00:00+00:00 — Coventry City v Chelsea
- 2026-12-27T16:30:00+00:00 — Manchester United v Nottingham Forest
- 2026-12-27T19:00:00+00:00 — Crystal Palace v Arsenal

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

- Aston Villa v Leeds United: current comparison prices unavailable
- Everton v Sunderland: current comparison prices unavailable
- Fulham v Brighton & Hove Albion: current comparison prices unavailable
- Ipswich Town v Brentford: current comparison prices unavailable
- Tottenham Hotspur v AFC Bournemouth: current comparison prices unavailable
- Hull City v Liverpool: current comparison prices unavailable
- Newcastle United v Manchester City: current comparison prices unavailable
- Coventry City v Chelsea: current comparison prices unavailable
- Manchester United v Nottingham Forest: current comparison prices unavailable
- Crystal Palace v Arsenal: current comparison prices unavailable
- Official club press conferences and confirmed XIs pending; FPL flags can lag announcements.
- Understat/Transfermarkt historical mapping backlogs not changed by weekly worker; unresolved identities remain excluded.
- European public schedules require official club/UEFA confirmation before any paper selection.
- Aston Villa v Leeds United: optional William Hill comparison unavailable (ValueError)
- Everton v Sunderland: optional William Hill comparison unavailable (HTTPError)
- Fulham v Brighton & Hove Albion: optional William Hill comparison unavailable (HTTPError)
- Ipswich Town v Brentford: optional William Hill comparison unavailable (HTTPError)
- Tottenham Hotspur v AFC Bournemouth: optional William Hill comparison unavailable (HTTPError)
- Hull City v Liverpool: optional William Hill comparison unavailable (HTTPError)
- Newcastle United v Manchester City: optional William Hill comparison unavailable (HTTPError)
- Coventry City v Chelsea: optional William Hill comparison unavailable (HTTPError)
- Manchester United v Nottingham Forest: optional William Hill comparison unavailable (HTTPError)
- Crystal Palace v Arsenal: optional William Hill comparison unavailable (HTTPError)
- Hull City v Liverpool — No verified William Hill prices at capture
- Aston Villa v Leeds United — No verified William Hill prices at capture
- Everton v Sunderland — No verified William Hill prices at capture
- Fulham v Brighton & Hove Albion — No verified William Hill prices at capture
- Ipswich Town v Brentford — No verified William Hill prices at capture
- Tottenham Hotspur v AFC Bournemouth — No verified William Hill prices at capture
- Newcastle United v Manchester City — No verified William Hill prices at capture
- Coventry City v Chelsea — No verified William Hill prices at capture
- Manchester United v Nottingham Forest — No verified William Hill prices at capture
- Crystal Palace v Arsenal — No verified William Hill prices at capture
- Hull City v Liverpool — No verified William Hill prices at capture
- Aston Villa v Leeds United — No verified William Hill prices at capture
- Everton v Sunderland — No verified William Hill prices at capture
- Fulham v Brighton & Hove Albion — No verified William Hill prices at capture
- Ipswich Town v Brentford — No verified William Hill prices at capture
- Tottenham Hotspur v AFC Bournemouth — No verified William Hill prices at capture
- Newcastle United v Manchester City — No verified William Hill prices at capture
- Coventry City v Chelsea — No verified William Hill prices at capture
- Manchester United v Nottingham Forest — No verified William Hill prices at capture
- Crystal Palace v Arsenal — No verified William Hill prices at capture

No model, selection, staking or eligibility rules changed. New entries are provisional watches with no stake. Existing decisions and settlements remain append-only.
