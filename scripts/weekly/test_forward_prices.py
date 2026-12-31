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

def row(book, h='1.90', d='3.80', a='3.60'):
    return (f'<tr><td>{book}</td><td>2.09 → {h} ▼ 9.1%</td>'
            f'<td>3.80 → {d} no change</td><td>3.40 → {a} ▲ 5.9%</td></tr>')

def with_rows(*rows):
    return SAMPLE.replace('</tbody>', ''.join(rows) + '</tbody>')


class Quotes(unittest.TestCase):
    def setUp(self):
        self.now = p._time('2026-12-15T10:00:00Z')
        clock = patch.object(p, '_now', return_value=self.now)
        clock.start()
        self.addCleanup(clock.stop)
        backup = patch.object(p, "_driver_page", side_effect=TimeoutError())
        backup.start()
        self.addCleanup(backup.stop)

    def test_decimal_right_hand_values(self):
        evidence, gaps = [], []
        html = with_rows(row('Betfair', '1.97', '3.95', '3.90'), row('Sky Bet'), row('Unknown'),
                         row('Best odds'), row('888sport',a='3.65'))
        with patch.object(p, '_page', return_value=html.encode()) as read:
            rows = p.collect_forward_prices([FIXTURE], [], evidence, gaps)
        read.assert_called_once_with(p.BASE + 'chelsea-vs-aston-villa-2026-12-21')
        common = dict(source=evidence[0]['url'],observedAt=self.now.isoformat())
        offers = [dict(common, book='William Hill',odds=[1.91,3.75,3.5]),
                  dict(common, book='888sport',odds=[1.90,3.80,3.65]),
                  dict(common, book='Sky Bet',odds=[1.90,3.80,3.60]),
                  dict(common, book='Betfair',odds=[1.97,3.95,3.90],termsUnverified=True)]
        self.assertEqual(rows, [dict(home=HOME,away=AWAY,odds=[1.91,3.75,3.50],book='William Hill',
                          **common,offers=offers,kickoff_time=FIXTURE['kickoff_time'])])
        self.assertEqual(gaps, [])

    def test_untrusted_ambiguous_and_incomplete_rows(self):
        html = with_rows(row('Betway'), row('BETWAY',a='3.65'), row('Sky Bet',a='NaN'),
                         row('Betfair',d='99.00'), row('Ladbrokes',a='1.01'), row('Grosvenor Sport'),
                         '<tr><td>Unibet</td><td>1.98 → 2.00</td></tr>', row('Max'), row('Best odds'))
        self.assertEqual(p.parse_offers(html, HOME, AWAY,p._time(FIXTURE['kickoff_time'])),
                         {'William Hill':[1.91,3.75,3.50], 'Grosvenor Sport':[1.9,3.8,3.6]})
        with self.assertRaises(ValueError):
            p.parse_offers(with_rows(row('William Hill'),row('Sky Bet')),HOME,AWAY,p._time(FIXTURE['kickoff_time']))
        with self.assertRaises(ValueError):
            p.parse_offers(html.replace('William Hill','Unknown'),HOME,AWAY,p._time(FIXTURE['kickoff_time']))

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

    def test_verified_current_provider_routes(self):
        # Exact slugs from the public Premier League fixture index, Dec 29.
        for team,slug in {'Arsenal':'arsenal','AFC Bournemouth':'bournemouth',
                'Brentford':'brentford','Brighton & Hove Albion':'brighton',
                'Chelsea':'chelsea','Everton':'everton','Fulham':'fulham',
                'Liverpool':'liverpool','Sunderland':'sunderland'}.items():
            self.assertEqual(p.SLUGS[team],slug)

    def test_single_digit_driver_days(self):
        for day in ('01', '09', '10'):
            kickoff = p._time(f'2027-01-{day}T20:00:00Z')
            self.assertEqual(p._driver_url('Leeds United', 'Everton', kickoff),
                             p.DRIVER_BASE + f'leeds-united-v-everton-odds-{day}-jan-2027')

    def test_sunderland_alias_only_on_404(self):
        fixture = dict(FIXTURE, home_team='Sunderland')
        raw = SAMPLE.replace(HOME, 'Sunderland').encode()
        url = p.BASE + 'sunderland-vs-aston-villa-2026-12-21'
        alt = url.replace('sunderland', 'sunderland-afc')
        with patch.object(p, '_page', side_effect=[p.HTTPError(url,404,'',{},None), raw]) as fetch:
            evidence = []
            quotes = p.collect_forward_prices([fixture], [], evidence, [])
            self.assertEqual([c.args[0] for c in fetch.call_args_list], [url, alt])
            self.assertEqual(quotes[0]['source'], alt)
            self.assertEqual(evidence[0]['url'], alt)
        for first in (p.HTTPError(url,503,'',{},None), SAMPLE.encode(), raw):
            with patch.object(p, '_page', side_effect=[first, raw]) as fetch:
                quotes = p.collect_forward_prices([fixture], [], [], [])
                fetch.assert_called_once_with(url)
                self.assertEqual(bool(quotes), first == raw)

    def test_tottenham_exact_consistent_labels(self):
        kickoff = p._time(FIXTURE['kickoff_time'])
        for label in ('Tottenham', 'Tottenham Hotspur'):
            html = SAMPLE.replace(AWAY, label)
            self.assertEqual(p.parse_match(html, HOME, 'Tottenham Hotspur', kickoff), [1.91,3.75,3.50])
        for html in (SAMPLE.replace(AWAY, 'Tottenham', 1), SAMPLE.replace(AWAY, 'Spurs'),
                     SAMPLE.replace(AWAY, 'Tottenham').replace('William Hill', 'Other')):
            with self.assertRaises(ValueError):
                p.parse_match(html, HOME, 'Tottenham Hotspur', kickoff)

    def test_missing_anchor_does_not_replace_named_book(self):
        gaps=[]
        html=with_rows(row('Coral')).replace('William Hill','Other')
        with patch.object(p,'_page',return_value=html.encode()):
            self.assertEqual(p.collect_forward_prices([FIXTURE],[],[],gaps),[])
        self.assertIn('Missing or ambiguous William Hill benchmark',gaps[0])
        self.assertIn('Coupon fixture missing or ambiguous',gaps[0])

    def test_driver_exact_fixture_fresh_current_and_header_order(self):
        # Structure inspected in the actual provider DOM. Values are synthetic.
        def cell(current, opening):
            return f'<td class="o"><span data-odds-decimal="{current}">{current}</span><small><span data-odds-decimal="{opening}">{opening}</span><span>▲</span></small></td>'
        def book(name,h,d,a,margin,stale=False):
            status='CHECKED 2 HOURS AGO' if stale else '&nbsp;'
            attrs=' style="opacity:.6"' if stale else ''
            # Header order is deliberately away/home/draw, not assumed H/D/A.
            return f'<tr{attrs}><td class="bk"><a>{name}</a><small>{status}</small></td>'+cell(a,"3.10")+cell(h,"2.05")+cell(d,"3.30")+f'<td>{margin}%</td></tr>'
        anchor=book("William Hill","1.91","3.75","3.50","7.6")
        coral=book("Coral","1.90","3.80","3.60","6.7")
        stale=book("Sky Bet","1.90","3.80","3.60","6.7",True)
        html=("<p>Premier League</p><h1>Chelsea v Aston Villa odds</h1>"
              '<div class="meta"><span>Football</span><span>EPL</span><span data-until="2026-12-21T20:00:00+00:00">soon</span></div>'
              '<h2>Odds at every bookie OPEN → NOW</h2><table><tr><th>Bookmaker</th><th>Aston Villa</th><th>Chelsea</th><th>Draw</th><th>Margin</th></tr>'
              +anchor+coral+stale+"</table><p>Prices we haven't checked in the last half hour are at the bottom.</p>")
        expected={'William Hill':[1.91,3.75,3.5],'Coral':[1.9,3.8,3.6]}
        kickoff=p._time(FIXTURE['kickoff_time'])
        self.assertEqual(p.parse_driver_offers(html,HOME,AWAY,kickoff),expected)
        for bad in [html.replace(anchor,book("William Hill","1.91","3.75","3.50","7.6",True)),
                    html.replace(anchor,anchor+anchor),html.replace('2026-12-21T20:00','2026-12-21T20:15'),
                    html.replace('Chelsea v Aston Villa','Arsenal v Aston Villa'),html.replace('EPL','EFL'),
                    html.replace("last half hour","last week"),html.replace('7.6%','99.0%')]:
            with self.assertRaises(ValueError):p.parse_driver_offers(bad,HOME,AWAY,kickoff)
        gaps,evidence=[],[]
        with patch.object(p,'_page',side_effect=TimeoutError()), patch.object(p,'_driver_page',return_value=html.encode()) as fetch:
            rows=p.collect_forward_prices([FIXTURE],[],evidence,gaps)
        fetch.assert_called_once_with(p.DRIVER_BASE+'chelsea-v-aston-villa-odds-21-dec-2026')
        self.assertEqual(rows[0]['odds'],expected['William Hill'])
        self.assertEqual([v['book'] for v in rows[0]['offers']],['William Hill','Coral'])
        self.assertTrue(all(v['source']==rows[0]['source'] for v in rows[0]['offers']))
        self.assertEqual(gaps,[])
        self.assertEqual(p._driver_url('Tottenham Hotspur','Brighton & Hove Albion',kickoff),
                         p.DRIVER_BASE+'tottenham-hotspur-v-brighton-and-hove-albion-odds-21-dec-2026')

    def test_csv_requires_specific_book_and_timestamp(self):
        coupon = {'Div':'E0','Date':'21/12/2026','Time':'20:00','HomeTeam':HOME,'AwayTeam':AWAY,
                  'AvgH':'2', 'AvgD':'3.7','AvgA':'3.6'}
        at = (self.now-dt.timedelta(minutes=3)).isoformat()
        evidence = [{'url':p.COUPON,'fetched_at':at}]
        with patch.object(p, '_page', side_effect=TimeoutError()) as read:
            gaps=[]
            self.assertEqual(p.collect_forward_prices([FIXTURE],[coupon],evidence,gaps),[])
            self.assertIn('TimeoutError',gaps[0])
            self.assertIn('Coupon missing named William Hill 1X2 prices',gaps[0])
            coupon.update(WHH='1.91',WHD='3.7',WHA='3.6')
            self.assertEqual(p.collect_forward_prices([FIXTURE],[coupon],[],[]),[])
            rows = p.collect_forward_prices([FIXTURE],[coupon],evidence,[])
            self.assertEqual(rows[0]['observedAt'],at)
            self.assertEqual(rows[0]['odds'],[1.91,3.7,3.6])
            self.assertEqual(read.call_count,3)
            self.assertEqual(rows[0]['offers'],[dict(book='William Hill',odds=[1.91,3.7,3.6],
                                                      source=p.COUPON,observedAt=at)])
        with patch.object(p, '_page',return_value=with_rows(row('Coral')).encode()):
            rows = p.collect_forward_prices([FIXTURE],[coupon],evidence,[])
            self.assertEqual(rows[0]['odds'],[1.91,3.75,3.5])
            self.assertEqual([x['book'] for x in rows[0]['offers']],['William Hill','Coral'])
            self.assertEqual({x['observedAt'] for x in rows[0]['offers']},{self.now.isoformat()})


if __name__ == '__main__':
    unittest.main()
