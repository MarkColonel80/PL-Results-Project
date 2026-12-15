"""Offline one-off export of the 2026/27 Form logit from the GW15 research archive.

python scripts/export_forward_form.py path/to/games.csv > data/forward-form.json
Python 3.12, NumPy 2.3.5, SciPy 1.17.0. No prices are used by the fit.
2018/19 initialises ratings. 2019/20 through 2025/26 fit the parameters.
2026/27 results only advance team histories, never the fit.
"""
import csv
import hashlib
import json
import os
import sys
from datetime import date
from itertools import groupby
from pathlib import Path

os.environ["OPENBLAS_NUM_THREADS"] = "1"
import numpy as np
from scipy.optimize import minimize
from scipy.special import softmax


def profile(t, venue, start):
    rows = t['rows']
    rest = (date.fromisoformat(start) - date.fromisoformat(t['last'])).days if rows else 15
    features = [t['elo'], t['eloX'], min(24, len(rows)), min(15, rest)]
    averages = []
    for subset in [rows[-6:], rows[-24:], [r for r in rows if r[0] == venue][-8:]]:
        prior = 4 * np.array([1.4, 1.4, 1.4, 1.4, 1.35])
        data = [[gf, ga, xf, xa, 3 if gf > ga else int(gf == ga)] for _, gf, ga, xf, xa in subset]
        avg = (prior + (np.sum(data, axis=0) if data else 0)) / (4 + len(subset))
        averages.append(avg)
        features.extend([avg[0] - avg[1], avg[2] - avg[3]])
    return np.array(features + [a[4] for a in averages] + [averages[1][2] + averages[1][3]])


def update(r, teams):
    h, a = teams[r['home']], teams[r['away']]
    hg, ag = int(r['hg']), int(r['ag'])
    xh, xa = float(r['hxg']), float(r['axg'])
    gd = hg - ag
    for k, diff in [('elo', gd), ('eloX', 0.3 * gd + 0.7 * (xh - xa))]:
        expected = 1 / (1 + 10 ** (-(h[k] - a[k] + 60) / 400))
        obs = (np.sign(diff) + 1) / 2 if k == 'elo' else 1 / (1 + np.exp(-1.6 * diff))
        delta = 22 * (obs - expected) * (1 + 0.22 * min(abs(diff), 4))
        h[k] += delta
        a[k] -= delta
    h['rows'].append([1, hg, ag, xh, xa])
    a['rows'].append([0, ag, hg, xa, xh])
    h['last'] = a['last'] = r['date']


def fit(X, y):
    mean, scale = X.mean(0), X.std(0)
    scale[scale <= 1e-6] = 1
    z = np.clip(np.column_stack((np.ones(len(y)), (X - mean) / scale)), -5, 5)

    def loss(w):
        p = softmax(np.log(1 / 3) + z @ w.reshape(-1, 3), axis=1)
        return -np.sum(y * np.log(p)) + 20 * (w @ w), (z.T @ (p - y)).ravel() + 40 * w

    opt = minimize(loss, np.zeros(z.shape[1] * 3), method='L-BFGS-B', jac=True, options={'ftol': 1e-11})
    if not opt.success:
        raise ValueError(opt.message)
    return dict(mean=mean.tolist(), scale=scale.tolist(), weights=opt.x.reshape(-1, 3).tolist())


def export(path, through_gw=15):
    if hashlib.sha256(path.read_bytes()).hexdigest() != '20846faf3a3d214204d613568b964d496825012f076c505620eae7787b3ac2ec':
        raise ValueError('Expected unmodified games.csv from PL-backtest-GW15.zip')
    teams, X, y = {}, [], []
    with path.open(encoding='utf-8') as f:
        rows = list(csv.DictReader(f))
    for year, season in groupby(rows, key=lambda r: int(r['year'])):
        season = list(season)
        prior, teams = teams, {}
        for name in sorted({r[k] for r in season for k in ('home', 'away')}):
            if name in prior:
                teams[name] = prior[name]
                for rating in ['elo', 'eloX']:
                    teams[name][rating] *= 0.8
            else:
                initial = -115 if year > 2018 else 0
                teams[name] = dict(elo=initial, eloX=initial, last='', rows=[])
        for start, matches in groupby(season, key=lambda r: r['date']):
            matches = list(matches)
            if 2019 <= year <= 2025:
                for r in matches:
                    h = profile(teams[r['home']], 1, start)
                    a = profile(teams[r['away']], 0, start)
                    X.append(np.r_[h - a, (h + a)[[2, 3, 13]]])
                    y.append(np.eye(3)[1 - np.sign(int(r['hg']) - int(r['ag']))])
            for r in matches:
                if year != 2026 or int(r['gw']) <= through_gw:
                    update(r, teams)
                    through = start
    assert len(X) == 2660 and len(teams) == 20
    for t in teams.values():
        rows = t['rows']
        while len(rows) > 24 and min(sum(r[0] == i for r in rows[1:]) for i in [0, 1]) >= 8:
            rows.pop(0)
    return dict(season='2026/27', through=through, teams=teams, **fit(np.array(X), np.array(y)))


if __name__ == '__main__':
    print(json.dumps(export(Path(sys.argv[1])), separators=(',', ':'), allow_nan=False))
