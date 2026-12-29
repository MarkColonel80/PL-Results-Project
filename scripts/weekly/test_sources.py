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

# Synthetic, non-personal feed records exercise the scope and fail-closed
# behaviour of the exact dual-provider candidate builder.
from copy import deepcopy
fid,code,source='900001','900002','900003'
fixture={'id':900004,'team_h':1,'team_a':2,'kickoff_time':'2026-12-28T19:30:00Z'}
native={'id':900005,'pageUrl':'/matches/synthetic#900005'}
teams={1:'Arsenal',2:'Chelsea'}
team_codes={1:'3',2:'8'}
element={'id':int(fid),'code':int(code),'opta_code':'p'+code,'team':1,'element_type':2,
         'first_name':'Synthetic','second_name':'Test','web_name':'Test','birth_date':'not copied'}
record={'player_id':fid,'player_code':code,'source_player_id':source,'source_match_id':str(native['id']),
        'source':'fotmob_native_verified_opta','team_name':'Arsenal','match_id':p.match_id('Arsenal','Chelsea')}
evidence=[{'url':url,'sha256':str(i)*64} for i,url in enumerate([p.API+'/bootstrap-static/',p.API+'/fixtures/','https://www.fotmob.com'+native['pageUrl']],1)]
def candidate(rows=None,known=None,players=None,ev=None):
 return p.reconciliation_candidates([record] if rows is None else rows,known or {},
        {int(fid):element} if players is None else players,teams,team_codes,{str(native['id']):(fixture,native)},
        evidence if ev is None else ev)
c=candidate()
assert len(c)==1 and c[0]['fpl_id']==fid and c[0]['permanent_code']==code and c[0]['fotmob_opta_id']==code
assert c[0]['team_code']=='3' and c[0]['position']=='Defender' and 'birth_date' not in c[0]
assert candidate([record,record])==c
assert candidate(known={fid:{'player_code':code}})==[]
p.validate_history_identities([record],{},c)
def reject(fn):
 try:fn()
 except (ValueError,KeyError):return
 raise AssertionError('Ambiguous or unverified identity accepted')
reject(lambda:candidate(known={fid:{'player_code':'12345'}}))
reject(lambda:candidate(known={'99999':{'player_code':code}}))
reject(lambda:candidate(players={int(fid):dict(element,opta_code='p99999')}))
reject(lambda:candidate([dict(record,source='unknown')]))
reject(lambda:candidate([dict(record,team_name='Chelsea')]))
reject(lambda:candidate(ev=evidence[:2]))
reject(lambda:candidate([record,dict(record,source_player_id='900006')]))
reject(lambda:p.validate_history_identities([dict(record,player_id='900007')],{},c))
print('Exact dual-provider reconciliation tests passed: candidate, idempotence, source/hash/team conflicts, and unverified history rejection.')
