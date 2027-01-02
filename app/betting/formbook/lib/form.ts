/** 2026/27 team-form logistic model. Only past results enter the ratings.
 * Rows are [home flag, goals for, goals against, xG for, xG against].
 * Team state rolls forward, while the scaler and coefficients stay frozen.
 */
export type Team = { elo: number; eloX: number; last: string; rows: number[][] };
export type FormState = {
  season: string; through: string; teams: Record<string, Team>;
  mean: number[]; scale: number[]; weights: number[][];
};
export type FormResult = {
  home: string; away: string; hg: number; ag: number;
  hxg: number; axg: number; date: string;
};

function day(date: string) {
  const ms = Date.parse(date);
  if (!Number.isFinite(ms) || new Date(ms).toISOString().slice(0, 10) !== date)
    throw new Error("Expected a valid ISO match date (YYYY-MM-DD)");
  return ms / 86400000;
}

function check(state: FormState, home: string, away: string, date: string) {
  if (state.season !== "2026/27" || date < "2026-08-01" || date >= "2027-07-01")
    throw new Error("Form model is only fitted for 2026/27");
  if (day(date) <= day(state.through)) throw new Error("Out-of-order form date: " + date);
  if (home === away || !Object.hasOwn(state.teams, home) || !Object.hasOwn(state.teams, away))
    throw new Error("Invalid form fixture: " + home + " v " + away);
}

function profile(t: Team, venue: number, start: string, window: number) {
  const {rows} = t;
  const summary = (games: number[][]) => {
    // Four neutral matches of shrinkage. The goals and xG priors cancel in differences.
    let gd = 0, xd = 0, points = 4 * 1.35, xTotal = 8 * 1.4;
    for (const [, gf, ga, xf, xa] of games) {
      gd += gf - ga;
      xd += xf - xa;
      points += gf > ga ? 3 : Number(gf === ga);
      xTotal += xf + xa;
    }
    return [gd, xd, points, xTotal].map(x => x / (games.length + 4));
  };
  const six = summary(rows.slice(-6)), all = summary(rows.slice(-window));
  const split = summary(rows.filter(r => r[0] === venue).slice(-8));
  return [
    t.elo, t.eloX, Math.min(window, rows.length), t.last ? Math.min(15, day(start) - day(t.last)) : 15,
    six[0], six[1], all[0], all[1], split[0], split[1], six[2], all[2], split[2], all[3],
  ];
}

/** Use the earliest date of the entire round for every fixture in that round. */
export function predictForm(state: FormState, home: string, away: string, roundStart: string, window=24) {
  check(state, home, away, roundStart);
  const h = profile(state.teams[home], 1, roundStart, window), a = profile(state.teams[away], 0, roundStart, window);
  const x = [...h.map((v, i) => v - a[i]), ...[2, 3, 13].map(i => h[i] + a[i])];
  const z = [1, ...x.map((v, i) => Math.max(-5, Math.min(5, (v - state.mean[i]) / state.scale[i])))];
  const logits = [0, 1, 2].map(c => z.reduce((s, v, i) => s + v * state.weights[i][c], 0));
  const scores = logits.map(l => Math.exp(l - Math.max(...logits)));
  const total = scores[0] + scores[1] + scores[2];
  if (!(total > 0)) throw new Error("Invalid form features or coefficients");
  return {h: scores[0] / total, d: scores[1] / total, a: scores[2] / total};
}

/** Supply a complete batch of finished matches in one call, before scoring later rounds. */
export function advanceForm(state: FormState, results: FormResult[]): FormState {
  const teams = { ...state.teams };
  let through = state.through;
  const seen = new Set<string>();
  const round = [...results].sort((x, y) => x.date.localeCompare(y.date) || x.home.localeCompare(y.home));
  for (const {home, away, hg, ag, hxg, axg, date} of round) {
    check(state, home, away, date);
    const key = JSON.stringify([home, away]);
    if (seen.has(key)) throw new Error("Repeated form fixture: " + key);
    seen.add(key);
    if (![hg,ag].every(x => Number.isInteger(x) && x >= 0) ||
        ![hxg,axg].every(x => Number.isFinite(x) && x >= 0))
      throw new Error("Missing or invalid form scores or xG: " + key);
    const h = teams[home], a = teams[away], gd = hg - ag;
    const xh = Math.round(hxg * 10000) / 10000, xa = Math.round(axg * 10000) / 10000;
    const change = (rating: "elo" | "eloX", diff: number) => {
      const expected = 1 / (1 + 10 ** (-(h[rating] - a[rating] + 60) / 400));
      const score = rating === "elo" ? (Math.sign(diff) + 1) / 2 : 1 / (1 + Math.exp(-1.6 * diff));
      return 22 * (score - expected) * (1 + 0.22 * Math.min(Math.abs(diff), 4));
    };
    const e = change("elo", gd), ex = change("eloX", 0.3 * gd + 0.7 * (xh - xa));
    function update(t: Team, sign: number, row: number[]) {
      // Retain 60 overall and at least eight at each venue, even with uneven schedules.
      const rows = [...t.rows, row];
      const counts = [0, 0];
      let pos = rows.length;
      while (pos && (rows.length - pos < 60 || counts[0] < 8 || counts[1] < 8))
        counts[rows[--pos][0]]++;
      return {elo: t.elo + sign * e, eloX: t.eloX + sign * ex, last: date, rows: rows.slice(pos)};
    }
    teams[home] = update(h, 1, [1, hg, ag, xh, xa]);
    teams[away] = update(a, -1, [0, ag, hg, xa, xh]);
    through = date;
  }
  return {...state, teams, through};
}

