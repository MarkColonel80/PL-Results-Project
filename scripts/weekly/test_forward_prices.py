"""Offline provider contract and failure tests. Run python3 scripts/weekly/test_forward_prices.py."""
import datetime as dt
import unittest
from unittest.mock import patch
import forward_prices as p


HOME, AWAY = 'Chelsea', 'Aston Villa'
FIXTURE = {'home_team': HOME, 'away_team': AWAY, 'season': '2026/27',
           'kickoff_time': '2026-12-21T20:00:00Z'}
SAMPLE = """<p>Premier League</p><h1>Chelsea vs Aston Villa odds</h1>
<time>Mon 21 Dec 20:00 UTC</time>
<table><tr><th>Bookmaker</th><th>Chelsea</th><th>Draw</th><th>Aston Villa</th></tr>
<tr><td>William Hill</td><td>10/11</td><td>11/4</td><td>5/2</td></tr></table>
<table><thead><tr><th>Bookmaker</th><th>Chelsea opened → now</th><th>Draw opened → now</th>
<th>Aston Villa opened → now</th></tr></thead>
<tbody><tr><td><img alt="William Hill logo"><span>William Hill</span></td>
<td><span>1.91</span> &rarr; 1.91 no change</td>
<td>3.80 → <strong>3.75</strong> ▼ 1.3%</td><td>3.40 → 3.50 ▲ 2.9%</td></tr></tbody></table>"""


class Quotes(unittest.TestCase):
    def setUp(self):
        self.now = p._time('2026-12-15T10:00:00Z')
        clock = patch.object(p, '_now', return_value=self.now)
        clock.start()
        self.addCleanup(clock.stop)

    def test_decimal_right_hand_values(self):
        evidence, gaps = [], []
        with patch.object(p, '_page', return_value=SAMPLE.encode()) as read:
            rows = p.collect_forward_prices([FIXTURE], [], evidence, gaps)
        read.assert_called_once_with(p.BASE + 'chelsea-fc-vs-aston-villa-2026-12-21')
        self.assertEqual(rows, [dict(home=HOME,away=AWAY,odds=[1.91,3.75,3.50],book='William Hill',
                          source=evidence[0]['url'],observedAt=self.now.isoformat(),kickoff_time=FIXTURE['kickoff_time'])])
        self.assertEqual(gaps, [])

    def test_mismatch_or_bad_prices(self):
        for a,b in [('Chelsea vs', 'Arsenal vs'), ('Draw opened', 'Home opened'),
                    ('Mon 21', 'Tue 22'), ('20:00 UTC', '20:15 UTC'), ('William Hill','Other'),
                    ('3.75','NaN'), ('3.50','1.00'), ('3.75','35.00'), ('3.50','1.50')]:
            with self.subTest(a=a,b=b), self.assertRaises(ValueError):
                p.parse_match(SAMPLE.replace(a,b), HOME, AWAY,p._time(FIXTURE['kickoff_time']))
        with self.assertRaises(ValueError):
            p.parse_match(SAMPLE+SAMPLE[SAMPLE.rfind('<table>'):], HOME, AWAY,p._time(FIXTURE['kickoff_time']))

    def test_outage_and_started(self):
        gaps = []
        with patch.object(p, '_page', side_effect=TimeoutError()) as read:
            self.assertEqual(p.collect_forward_prices([FIXTURE,dict(FIXTURE,kickoff_time=self.now.isoformat())],[],[],gaps),[])
        read.assert_called_once()
        self.assertIn('TimeoutError',gaps[0])

    def test_csv_requires_specific_book_and_timestamp(self):
        coupon = {'Div':'E0','Date':'21/12/2026','Time':'20:00','HomeTeam':HOME,'AwayTeam':AWAY,
                  'AvgH':'2', 'AvgD':'3.7','AvgA':'3.6'}
        at = (self.now-dt.timedelta(minutes=3)).isoformat()
        evidence = [{'url':p.COUPON,'fetched_at':at}]
        with patch.object(p, '_page', side_effect=TimeoutError()) as read:
            self.assertEqual(p.collect_forward_prices([FIXTURE],[coupon],evidence,[]),[])
            coupon.update(WHH='1.91',WHD='3.7',WHA='3.6')
            self.assertEqual(p.collect_forward_prices([FIXTURE],[coupon],[],[]),[])
            rows = p.collect_forward_prices([FIXTURE],[coupon],evidence,[])
            self.assertEqual(rows[0]['observedAt'],at)
            self.assertEqual(rows[0]['odds'],[1.91,3.7,3.6])
            self.assertEqual(read.call_count,2)


if __name__ == '__main__':
    unittest.main()
