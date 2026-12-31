"""Optional UK 1X2 prices for prospective simulations. No database or ledger writes.

William Hill anchors the model. Each comparison set uses one match-page read.
observedAt is the retrieval time. Execution and bookmaker terms are unverified.
"""
import datetime as dt
import hashlib
from html.parser import HTMLParser
import math
import re
from urllib.error import HTTPError
from urllib.request import Request, build_opener, HTTPRedirectHandler
from zoneinfo import ZoneInfo

BOOK = 'William Hill'
# Stable order for equal prices. Keep Betfair last because commission may apply.
BOOKS = (BOOK, '888sport', 'Betway', 'Coral', 'Grosvenor Sport', 'Ladbrokes',
         'LiveScore Bet', 'Paddy Power', 'Sky Bet', 'Unibet', 'Virgin Bet', 'Betfair')
COUPON = 'https://www.football-data.co.uk/fixtures.csv'
BASE = 'https://www.oddsderby.co.uk/odds/match/'
DRIVER_BASE = 'https://oddsdriver.co.uk/odds/'
DRIVER_LABELS = {'AFC Bournemouth':'Bournemouth','Brighton & Hove Albion':'Brighton and Hove Albion'}
SLUGS = {
    'Arsenal':'arsenal', 'Aston Villa':'aston-villa', 'AFC Bournemouth':'bournemouth',
    'Brentford':'brentford', 'Brighton & Hove Albion':'brighton',
    'Chelsea':'chelsea', 'Coventry City':'coventry-city', 'Crystal Palace':'crystal-palace',
    'Everton':'everton', 'Fulham':'fulham', 'Hull City':'hull-city', 'Ipswich Town':'ipswich-town',
    'Leeds United':'leeds-united', 'Liverpool':'liverpool', 'Manchester City':'manchester-city',
    'Manchester United':'manchester-united', 'Newcastle United':'newcastle-united',
    'Nottingham Forest':'nottingham-forest', 'Sunderland':'sunderland',
    'Tottenham Hotspur':'tottenham-hotspur',
}
LABELS = {'AFC Bournemouth':'Bournemouth', 'Brighton & Hove Albion':'Brighton'}
CSV_LABELS = {**LABELS, 'Manchester United':'Man United', 'Manchester City':'Man City',
              'Tottenham Hotspur':'Tottenham', 'Newcastle United':'Newcastle',
              'Nottingham Forest':"Nott'm Forest", 'Leeds United':'Leeds',
              'Hull City':'Hull', 'Ipswich Town':'Ipswich', 'Coventry City':'Coventry'}


def _now():
    return dt.datetime.now(dt.timezone.utc)


def _time(value):
    d = dt.datetime.fromisoformat(value.replace('Z', '+00:00'))
    if d.tzinfo is None:
        raise ValueError('Missing timezone')
    return d.astimezone(dt.timezone.utc)


def _validate(values):
    odds = [float(x) for x in values]
    if len(odds) != 3 or not all(math.isfinite(x) and 1 < x <= 500 for x in odds):
        raise ValueError('Invalid odds')
    if not 1 <= sum(1/x for x in odds) <= 1.25:
        raise ValueError('Invalid book margin')
    return odds


def _clean(s):
    return ''.join(s.split()).casefold()


class _MatchPage(HTMLParser):
    """Extract visible headings and table cells, ignoring application scripts."""
    def __init__(self):
        super().__init__()
        self.text, self.titles, self.tables = [], [], []
        self.title, self.cell, self.row, self.table = None, None, None, None
        self.skip = 0

    def handle_starttag(self, tag, attrs):
        if tag in ('script', 'style', 'svg', 'template'):
            self.skip += 1
        if self.skip:
            return
        if tag == 'h1':
            self.title = []
        elif tag == 'table':
            self.table = []
        elif tag == 'tr':
            self.row = []
        elif tag in ('td', 'th'):
            self.cell = []

    def handle_data(self, data):
        if not self.skip:
            for part in (self.text, self.title, self.cell):
                if part is not None:
                    part.append(data)

    def handle_endtag(self, tag):
        if tag in ('script', 'style', 'svg', 'template'):
            self.skip = max(0, self.skip-1)
        elif not self.skip:
            if tag == 'h1' and self.title is not None:
                self.titles.append(_clean(''.join(self.title)))
                self.title = None
            elif tag in ('td', 'th') and self.row is not None and self.cell is not None:
                self.row.append(_clean(''.join(self.cell)))
                self.cell = None
            elif tag == 'tr' and self.table is not None and self.row is not None:
                self.table.append(self.row)
                self.row = None
            elif tag == 'table' and self.table is not None:
                self.tables.append(self.table)
                self.table = None



class _DriverPage(_MatchPage):
    """Parse the visible comparison table and the explicitly labelled current
    decimal span. A nested <small> span is the opening price, not the quote.
    """
    def __init__(self):
        super().__init__()
        self.rich_tables, self.meta_times = [], []
        self.rich_table = self.rich_row = self.rich_cell = None
        self.meta_depth = self.small_depth = 0
        self.row_attrs = {}

    def handle_starttag(self, tag, attrs):
        super().handle_starttag(tag, attrs)
        if self.skip:
            return
        a = dict(attrs)
        if tag == 'div' and (self.meta_depth or 'meta' in (a.get('class') or '').split()):
            self.meta_depth += 1
        if self.meta_depth and a.get('data-until'):
            self.meta_times.append(a['data-until'])
        if tag == 'table':
            self.rich_table = []
        elif tag == 'tr' and self.rich_table is not None:
            self.rich_row = []
            self.row_attrs = a
        elif tag in ('td','th') and self.rich_row is not None:
            self.rich_cell = {'prices':[], 'class':(a.get('class') or '').split()}
            self.small_depth = 0
        elif self.rich_cell is not None:
            if tag == 'small':
                self.small_depth += 1
            if tag == 'span' and not self.small_depth and a.get('data-odds-decimal'):
                self.rich_cell['prices'].append(a['data-odds-decimal'])

    def handle_endtag(self, tag):
        if not self.skip:
            if tag == 'div' and self.meta_depth:
                self.meta_depth -= 1
            if tag == 'small' and self.small_depth:
                self.small_depth -= 1
            elif tag in ('th','td') and self.rich_cell is not None and self.cell is not None:
                self.rich_cell['text'] = _clean(''.join(self.cell))
                self.rich_row.append(self.rich_cell)
                self.rich_cell = None
            elif tag == 'tr' and self.rich_row is not None:
                self.rich_table.append((self.row_attrs,self.rich_row))
                self.rich_row = None
            elif tag == 'table' and self.rich_table is not None:
                self.rich_tables.append(self.rich_table)
                self.rich_table = None
        super().handle_endtag(tag)


def _driver_label(team):
    return DRIVER_LABELS.get(team,team)


def _driver_url(home,away,kickoff):
    local = kickoff.astimezone(ZoneInfo('Europe/London'))
    slug = lambda t: re.sub(r'[^a-z0-9]+','-',_driver_label(t).casefold()).strip('-')
    return DRIVER_BASE + f'{slug(home)}-v-{slug(away)}-odds-{local.day:02d}-{local.strftime("%b").lower()}-{local.year}'


def parse_driver_offers(html,home,away,kickoff):
    page = _DriverPage()
    page.feed(html); page.close()
    h,a = (_driver_label(t) for t in (home,away))
    text = _clean(''.join(page.text))
    if (page.titles != [_clean(f'{h} v {a} odds')] or 'premierleague' not in text or 'footballepl' not in text
            or len(page.meta_times)!=1 or _time(page.meta_times[0])!=kickoff):
        raise ValueError('Backup fixture mismatch')
    if "priceswehaven'tcheckedinthelasthalfhourareatthebottom" not in text or 'opennow' not in text.replace('→',''):
        raise ValueError('Backup freshness contract missing')
    expected = ['bookmaker',_clean(h),'draw',_clean(a),'margin']
    tables=[]
    for t in page.rich_tables:
        if not t:continue
        headings=[c['text'] for c in t[0][1]]
        if len(headings)==5 and headings[0]=='bookmaker' and headings[-1]=='margin' and set(headings)==set(expected):
            tables.append((headings,t))
    if len(tables)!=1:
        raise ValueError('Backup 1X2 table missing or ambiguous')
    headings,table=tables[0]
    indexes=[headings.index(label) for label in expected[1:4]]
    by_book={}
    for book in BOOKS:
        label=_clean(book)
        # Stale rows append CHECKED... to the explicit bookmaker name;
        # duplicates, including stale+fresh, are ambiguous.
        matches=[(attrs,row) for attrs,row in table[1:] if row and (row[0]['text']==label or row[0]['text'].startswith(label+'checked'))]
        if len(matches)!=1:continue
        attrs,row=matches[0]
        if len(row)!=5 or row[0]['text']!=label or attrs.get('style') or 'hidden' in attrs:continue
        cells=[row[i] for i in indexes]
        if any('o' not in c['class'] or len(c['prices'])!=1 or not re.fullmatch(r'[0-9]+(?:[.][0-9]+)?',c['prices'][0]) for c in cells):continue
        try:
            odds=_validate([c['prices'][0] for c in cells])
            margin=re.fullmatch(r'([0-9]+(?:[.][0-9]+)?)%',row[4]['text'])
            if not margin or abs(100*(sum(1/x for x in odds)-1)-float(margin[1]))>.15:continue
            by_book[book]=odds
        except ValueError:
            continue
    if BOOK not in by_book:
        raise ValueError('Backup William Hill quote missing, stale or ambiguous')
    return by_book


def _driver_page(url):
    return _page(url)

def _current_odds(row):
    if len(row) != 4:
        raise ValueError('Incomplete 1X2 row')
    values = []
    for cell in row[1:]:
        quote = re.fullmatch(r'[0-9]+[.][0-9]+→([0-9]+[.][0-9]+)(?:nochange|[▲▼][0-9]+(?:[.][0-9]+)?%)?', cell)
        if not quote:
            raise ValueError('Unexpected price format')
        values.append(quote[1])
    return _validate(values)


def parse_offers(html, home, away, kickoff):
    page = _MatchPage()
    page.feed(html)
    page.close()
    def labels(team):
        if team == 'Tottenham Hotspur':
            return (team, 'Tottenham')
        return (LABELS.get(team, team),)

    # Require the same exact label pair in the title and the movement table.
    pairs = [(h, a) for h in labels(home) for a in labels(away)]
    titles = [_clean(f'{h} vs {a} odds') for h, a in pairs]
    text = _clean(''.join(page.text))
    when = kickoff.strftime('%a ') + str(kickoff.day) + kickoff.strftime(' %b %H:%M UTC')
    if (len(page.titles) != 1 or page.titles[0] not in titles or 'premierleague' not in text
            or _clean(when) not in text.replace(kickoff.strftime('%a0').lower(), kickoff.strftime('%a').lower())):
        raise ValueError('Fixture mismatch')
    # The first table displays rounded fractions. Only use the movement table's
    # decimal right-hand prices, never opening values or the aggregate best row.
    headers = [['bookmaker'] + [_clean(label + ' opened → now') for label in (h, 'Draw', a)]
               for h, a in pairs]
    tables = [table for table in page.tables if table and table[0] in headers]
    if len(tables) != 1 or tables[0][0] != headers[titles.index(page.titles[0])]:
        raise ValueError('Missing or ambiguous 1X2 table')
    by_book = {}
    for book in BOOKS:
        matches = [r for r in tables[0][1:] if r and r[0] == _clean(book)]
        # Any duplicate disqualifies this bookmaker, even if one row looks valid.
        if len(matches) != 1:
            continue
        try:
            by_book[book] = _current_odds(matches[0])
        except ValueError:
            continue
    if BOOK not in by_book:
        raise ValueError('Missing or ambiguous William Hill benchmark')
    return by_book


def parse_match(html, home, away, kickoff):
    return parse_offers(html, home, away, kickoff)[BOOK]


class _NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, *args):
        return None


def _page(url):
    req = Request(url, headers={'User-Agent':'PL-Results-Project weekly research/1.0',
                                'Accept':'text/html'})
    with build_opener(_NoRedirect).open(req, timeout=6) as response:
        if response.status != 200 or response.headers.get_content_type() != 'text/html':
            raise ValueError('Unexpected response')
        raw = response.read(2_000_000)
    if len(raw) >= 2_000_000:
        raise ValueError('Oversize page')
    return raw


def _coupon(prices, evidence, home, away, kickoff):
    # Weekend CSV generally appears only on Fridays. Never treat Avg or Max
    # as a single bookmaker, or timestamp an old retrieval as a new one.
    local = kickoff.astimezone(ZoneInfo('Europe/London'))
    matches = [r for r in prices if r.get('Div') == 'E0'
               and r.get('Date') == local.strftime('%d/%m/%Y') and r.get('Time') == local.strftime('%H:%M')
               and r.get('HomeTeam') == CSV_LABELS.get(home, home)
               and r.get('AwayTeam') == CSV_LABELS.get(away, away)]
    stamps = [e['fetched_at'] for e in evidence if e['url'] == COUPON]
    if len(matches) != 1:
        raise ValueError('Coupon fixture missing or ambiguous')
    if len(stamps) != 1:
        raise ValueError('Coupon capture missing or ambiguous')
    if not dt.timedelta(0) <= _now()-_time(stamps[0]) < dt.timedelta(minutes=15):
        raise ValueError('Coupon capture stale')
    columns = ['WH'+side for side in 'HDA']
    if any(not matches[0].get(key) for key in columns):
        raise ValueError('Coupon missing named William Hill 1X2 prices')
    return _validate([matches[0][key] for key in columns]), stamps[0]


def _failure(exc):
    # Only emit controlled diagnostics, not raw third-party response data.
    messages = {
        'Missing or ambiguous William Hill benchmark', 'Fixture mismatch',
        'Missing or ambiguous 1X2 table', 'Unexpected response', 'Oversize page',
        'Coupon fixture missing or ambiguous', 'Coupon capture missing or ambiguous',
        'Coupon capture stale', 'Coupon missing named William Hill 1X2 prices',
        'Invalid odds', 'Invalid book margin', 'Backup fixture mismatch', 'Backup freshness contract missing',
        'Backup 1X2 table missing or ambiguous', 'Backup William Hill quote missing, stale or ambiguous',
    }
    if isinstance(exc, ValueError) and str(exc) in messages:
        return str(exc)
    if type(exc).__name__ == 'HTTPError' and isinstance(getattr(exc, 'code', None), int):
        return 'HTTP '+str(exc.code)
    return type(exc).__name__


def collect_forward_prices(upcomingrows, prices, evidence, gaps):
    """Keep missing quotes absent, with bounded reads and per-fixture failure isolation."""
    result = []
    for fixture in upcomingrows[:20]:
        home, away = fixture['home_team'], fixture['away_team']
        try:
            kickoff = _time(fixture['kickoff_time'])
            if fixture['season'] != '2026/27' or kickoff <= _now():
                continue
            try:
                url = BASE + f'{SLUGS[home]}-vs-{SLUGS[away]}-{kickoff.date()}'
                try:
                    raw = _page(url)
                except HTTPError as error:
                    # OddsDerby uses both Sunderland routes. Never retry a bad market.
                    if error.code != 404 or 'Sunderland' not in (home, away):
                        raise
                    url = url.replace('sunderland', 'sunderland-afc')
                    raw = _page(url)
                observed = _now().isoformat()
                evidence.append({'url':url, 'fetched_at':observed,
                                 'sha256':hashlib.sha256(raw).hexdigest(), 'bytes':len(raw)})
                by_book = parse_offers(raw.decode('utf-8'), home, away, kickoff)
            except Exception as primary:
                # Never combine a separate coupon with comparison-page offers.
                try:
                    odds, observed = _coupon(prices, evidence, home, away, kickoff)
                except Exception as backup:
                    try:
                        url = _driver_url(home,away,kickoff)
                        raw = _driver_page(url)
                        observed = _now().isoformat()
                        evidence.append({'url':url,'fetched_at':observed,
                                         'sha256':hashlib.sha256(raw).hexdigest(),'bytes':len(raw)})
                        by_book = parse_driver_offers(raw.decode('utf-8'),home,away,kickoff)
                    except Exception as alternate:
                        gaps.append(f'{home} v {away}: optional {BOOK} comparison unavailable (OddsDerby: {_failure(primary)}; Football-Data: {_failure(backup)}; OddsDriver: {_failure(alternate)})')
                        continue
                else:
                    url = COUPON
                    by_book = {BOOK: odds}
            if _time(observed) < kickoff and _now() < kickoff:
                offers = [{'book':book, 'odds':values, 'source':url, 'observedAt':observed,
                           **({'termsUnverified':True} if book == 'Betfair' else {})}
                          for book, values in by_book.items()]
                if len(offers) == 1:
                    gaps.append(f'{home} v {away}: only {BOOK} available for comparison')
                result.append({'home':home, 'away':away, 'kickoff_time':fixture['kickoff_time'],
                               'odds':by_book[BOOK], 'book':BOOK, 'source':url, 'observedAt':observed,
                               'offers':offers})
        except Exception as exc:
            gaps.append(f'{home} v {away}: optional {BOOK} comparison unavailable ({_failure(exc)})')
    return result
