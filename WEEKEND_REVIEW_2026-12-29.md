# Weekly review — 2026-12-29

All fixtures in official GW17 have been verified complete. Frozen forecasts and recorded paper decisions were reviewed before imports.

- Aston Villa 2–0 Leeds United
- Everton 0–2 Sunderland
- Fulham 0–4 Brighton & Hove Albion
- Ipswich Town 0–0 Brentford
- Tottenham Hotspur 1–0 AFC Bournemouth
- Hull City 1–1 Liverpool
- Newcastle United 1–2 Manchester City
- Coventry City 1–3 Chelsea
- Manchester United 2–0 Nottingham Forest
- Crystal Palace 1–1 Arsenal

## Scorecard

{
  "round": {
    "research": {
      "n": 10,
      "brier": 0.6530861910351695,
      "log_loss": 1.0745565925572813,
      "accuracy": 0.5
    },
    "current": {
      "n": 10,
      "brier": 0.6551134817229413,
      "log_loss": 1.0780983433407865,
      "accuracy": 0.4
    },
    "market": {
      "n": 10,
      "brier": 0.64870977985646,
      "log_loss": 1.0589571726285274,
      "accuracy": 0.6
    }
  },
  "cumulative": {
    "research": {
      "n": 115,
      "brier": 0.623329461980817,
      "log_loss": 1.0351018067102786,
      "accuracy": 0.4434782608695652
    },
    "current": {
      "n": 115,
      "brier": 0.6351159509898306,
      "log_loss": 1.0503093176684357,
      "accuracy": 0.45217391304347826
    },
    "market": {
      "n": 105,
      "brier": 0.6240825186019754,
      "log_loss": 1.0340449571661103,
      "accuracy": 0.5047619047619047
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

- 2026-12-29T19:30:00+00:00 — Hull City v Leeds United
- 2026-12-29T19:30:00+00:00 — Tottenham Hotspur v Brighton & Hove Albion
- 2026-12-29T20:15:00+00:00 — Everton v Manchester City
- 2026-12-30T19:30:00+00:00 — Coventry City v Brentford
- 2026-12-30T19:30:00+00:00 — Crystal Palace v AFC Bournemouth
- 2026-12-30T19:30:00+00:00 — Fulham v Arsenal
- 2026-12-30T19:30:00+00:00 — Manchester United v Sunderland
- 2026-12-30T19:30:00+00:00 — Newcastle United v Nottingham Forest
- 2026-12-30T20:15:00+00:00 — Aston Villa v Liverpool
- 2026-12-30T20:15:00+00:00 — Ipswich Town v Chelsea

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

- Official club press conferences and confirmed XIs pending; FPL flags can lag announcements.
- Understat/Transfermarkt historical mapping backlogs not changed by weekly worker; unresolved identities remain excluded.
- European public schedules require official club/UEFA confirmation before any paper selection.
- Hull City v Leeds United: optional William Hill comparison unavailable (KeyError)
- Tottenham Hotspur v Brighton & Hove Albion: optional William Hill comparison unavailable (KeyError)
- Everton v Manchester City: optional William Hill comparison unavailable (KeyError)
- Coventry City v Brentford: optional William Hill comparison unavailable (KeyError)
- Crystal Palace v AFC Bournemouth: optional William Hill comparison unavailable (KeyError)
- Fulham v Arsenal: optional William Hill comparison unavailable (KeyError)
- Manchester United v Sunderland: optional William Hill comparison unavailable (KeyError)
- Newcastle United v Nottingham Forest: optional William Hill comparison unavailable (KeyError)
- Aston Villa v Liverpool: optional William Hill comparison unavailable (KeyError)
- Ipswich Town v Chelsea: optional William Hill comparison unavailable (KeyError)
- Hull City v Leeds United — No verified William Hill prices at capture
- Tottenham Hotspur v Brighton & Hove Albion — No verified William Hill prices at capture
- Everton v Manchester City — No verified William Hill prices at capture
- Coventry City v Brentford — No verified William Hill prices at capture
- Crystal Palace v AFC Bournemouth — No verified William Hill prices at capture
- Fulham v Arsenal — No verified William Hill prices at capture
- Manchester United v Sunderland — No verified William Hill prices at capture
- Newcastle United v Nottingham Forest — No verified William Hill prices at capture
- Aston Villa v Liverpool — No verified William Hill prices at capture
- Ipswich Town v Chelsea — No verified William Hill prices at capture
- Hull City v Leeds United — No verified William Hill prices at capture
- Tottenham Hotspur v Brighton & Hove Albion — No verified William Hill prices at capture
- Everton v Manchester City — No verified William Hill prices at capture
- Coventry City v Brentford — No verified William Hill prices at capture
- Crystal Palace v AFC Bournemouth — No verified William Hill prices at capture
- Fulham v Arsenal — No verified William Hill prices at capture
- Manchester United v Sunderland — No verified William Hill prices at capture
- Newcastle United v Nottingham Forest — No verified William Hill prices at capture
- Aston Villa v Liverpool — No verified William Hill prices at capture
- Ipswich Town v Chelsea — No verified William Hill prices at capture

No model, selection, staking or eligibility rules changed. New entries are provisional watches with no stake. Existing decisions and settlements remain append-only.
