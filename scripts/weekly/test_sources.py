import importlib.util,pathlib,unittest.mock as mock
spec=importlib.util.spec_from_file_location('prepare',pathlib.Path(__file__).with_name('prepare.py'));p=importlib.util.module_from_spec(spec);spec.loader.exec_module(p)
with mock.patch.object(p.urllib.request,'urlopen',side_effect=TimeoutError('forced')) as call, mock.patch.object(p.time,'sleep'):
 assert p.fetch('https://fantasy.premierleague.com/api/test-timeout/',optional=True) is None
 assert call.call_count==3 and 'TimeoutError' in p.gaps[-1]
with mock.patch.object(p.urllib.request,'urlopen',side_effect=TimeoutError('forced')),mock.patch.object(p.time,'sleep'):
 try:p.fetch('https://fantasy.premierleague.com/api/test-timeout/');raise AssertionError('Essential timeout accepted')
 except RuntimeError:pass
assert p.match_id('Brighton & Hove Albion','Manchester United')=='26-27-prem-brighton-hove-albion-vs-manchester-united'
print('Source timeout tests passed: bounded three attempts, optional gap, essential failure, canonical team ID.')

# Native-page transport must reject missing data, wrong season and wrong match IDs.
import json
page=lambda props:'<html><script id="__NEXT_DATA__" type="application/json">'+json.dumps({'props':{'pageProps':props}})+'</script></html>'
with mock.patch.object(p,'fetch',return_value=page({'details':{'id':47,'selectedSeason':'2026/2027'},'fixtures':{'allMatches':[]}})):
 assert p.fotmob_league(47)['details']['id']==47
with mock.patch.object(p,'fetch',return_value=page({'details':{'id':47,'selectedSeason':'2025/2026'},'fixtures':{'allMatches':[]}})):
 try:p.fotmob_league(47);raise AssertionError('Wrong season accepted')
 except ValueError:pass
with mock.patch.object(p,'fetch',return_value='<html>Access unavailable</html>'):
 try:p.fotmob_page('https://www.fotmob.com/test');raise AssertionError('Missing native data accepted')
 except ValueError:pass
 assert p.fotmob_page('https://www.fotmob.com/test',optional=True) is None
with mock.patch.object(p,'fetch',return_value=page({'general':{'matchId':'124'}})):
 try:p.fotmob_match({'id':'123','pageUrl':'/matches/test#123'});raise AssertionError('Wrong native match accepted')
 except ValueError:pass
print('Native-page identity tests passed: valid source, wrong season/match and unavailable payload checks.')
