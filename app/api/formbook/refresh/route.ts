import {teams,uk} from '../../../betting/formbook/lib/engine'
import captured from '../../../../data/forward-best.json'
export const dynamic='force-dynamic'
const aliases=['Bournemouth','Arsenal','Aston Villa','Brentford','Brighton','Chelsea','Coventry','Crystal Palace','Everton','Fulham','Hull','Ipswich','Leeds','Liverpool','Man City','Man United','Newcastle',"Nott'm Forest",'Sunderland','Tottenham']
function club(x:string){return teams.find(n=>n===x)??teams[aliases.indexOf(x)]}
async function get(url:string){
 const r=await fetch(url,{cache:'no-store',signal:AbortSignal.timeout(9500),headers:{Accept:"*/*"}})
 if(!r.ok)throw Error('No response')
 return r.text()
}
function csv(raw:string){
 const [first,...rest]=raw.replace(/^\uFEFF/,'').trim().split(/\r?\n/)
 const header=first.split(',')
 return rest.map(line=>Object.fromEntries(line.split(',').map((v,i)=>[header[i],v.trim()]))).filter(r=>r.Div==='E0'&&r.Date&&r.HomeTeam&&r.AwayTeam)
}
export async function GET(){
 const base='https://fantasy.premierleague.com/api/',coupon='https://www.football-data.co.uk/fixtures.csv',results='https://www.football-data.co.uk/mmz4281/2627/E0.csv'
 const [boot,fixtures,odds,finals]=await Promise.all([base+'bootstrap-static/',base+'fixtures/',coupon,results].map(u=>get(u).catch(()=>'')))
 const parse=(s:string)=>{try{return JSON.parse(s)}catch{return null}}
 const f=parse(boot),list=parse(fixtures)
 const names:Record<number,string>={},news:Record<string,string[]>={}
 if(f?.teams?.length===20&&f.events?.some((x:any)=>x.deadline_time?.startsWith('2026-08'))){
  for(const t of f.teams){const i=['BOU','ARS','AVL','BRE','BHA','CHE','COV','CRY','EVE','FUL','HUL','IPS','LEE','LIV','MCI','MUN','NEW','NFO','SUN','TOT'].indexOf(t.short_name);names[t.id]=teams[i];news[teams[i]]=[]}
  for(const p of f.elements)if(p.news&&p.status!=='u'&&news[names[p.team]])news[names[p.team]].push(p.web_name+' – '+p.news)
 }
 const now=uk(new Date())
 const games=Array.isArray(list)?list.filter(x=>x.event>=19&&x.event<=38&&x.kickoff_time&&names[x.team_h]&&names[x.team_a]).map(x=>({gw:x.event,h:names[x.team_h],a:names[x.team_a],ko:uk(new Date(x.kickoff_time)),score:x.finished&&Number.isInteger(x.team_h_score)&&Number.isInteger(x.team_a_score)?[x.team_h_score,x.team_a_score]:undefined})).filter(x=>x.ko.startsWith('2027-')):[]
 for(const e of captured.entries){
  if(e.round<20)continue
  if(!games.some(x=>x.h===e.home&&x.a===e.away))games.push({h:e.home,a:e.away,gw:e.round,ko:uk(new Date(e.kickoff)),score:undefined})
 }
 const prices=csv(odds).map(r=>{
 const books={WH:'William Hill',B365:'bet365',BW:'bwin',BV:'BetVictor',PP:'Paddy Power',SKB:'Sky Bet',BFD:'Betfred'}
 const lines=Object.entries(books).map(([k,b])=>[b,...['H','D','A'].map(s=>Number(r[k+s]))]).filter(l=>l.slice(1).every(x=>Number(x)>1&&Number(x)<1001))
 return {h:club(r.HomeTeam),a:club(r.AwayTeam),ko:r.Date.split('/').reverse().join('-')+'T'+r.Time?.padStart(5,'0'),lines}
 }).filter(p=>p.h&&p.a&&p.lines.length&&p.ko>now)
 const originalPanels=captured.entries.flatMap(e=>{
 const q=e.quote
 if(e.round<20||!q||Date.parse(q.observedAt)>=Date.parse(e.kickoff))return []
 return [{h:e.home,a:e.away,ko:uk(new Date(e.kickoff)),lines:q.offers.map(x=>[x.book,...x.odds]),stamp:q.observedAt,url:q.source}]
 })
 const scores=csv(finals).filter(r=>r.FTHG&&r.FTAG).map(r=>({h:club(r.HomeTeam),a:club(r.AwayTeam),date:r.Date.split('/').reverse().join('-'),score:[+r.FTHG,+r.FTAG],xg:r.HxG&&r.AxG?[+r.HxG,+r.AxG]:undefined}))
 return Response.json({news,games,prices,originalPanels,scores,coupon,results,stamp:new Date().toISOString()},{headers:{'Cache-Control':'no-store'}})
}
