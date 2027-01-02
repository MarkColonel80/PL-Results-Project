import type {Game} from './engine'
export function applyTable(games:Game[],week:number,source:string,now:string,at:string){
 const copy=structuredClone(games),seen=new Set<number>()
 const text=source.trimEnd().split(/\r?\n/)
 if(text.length<2)throw Error('Paste a header and at least one fixture.')
 const split=(s:string)=>s.split(source.includes('\t')?'\t':',').map(x=>x.trim())
 const header=split(text[0]).map(k=>k.toLowerCase())
 for(const key of ['home','away'])if(!header.includes(key))throw Error('Include Home and Away columns.')
 const norm=(x:string)=>x.toLowerCase().replace(/[^a-z]/g,'')
 const alias:Record<string,string>={brighton:'Brighton & Hove Albion',bournemouth:'AFC Bournemouth',manutd:'Manchester United',manunited:'Manchester United',mancity:'Manchester City',ipswich:'Ipswich Town',hull:'Hull City',spurs:'Tottenham Hotspur',tottenham:'Tottenham Hotspur',leeds:'Leeds United',coventry:'Coventry City',newcastle:'Newcastle United',nottmforest:'Nottingham Forest'}
 const name=(x='')=>norm(alias[norm(x)]??x)
 for(const [i,line] of text.slice(1).entries()){
  if(!line.trim())continue
  const cells=split(line)
  if(cells.length>header.length)throw Error('Unexpected columns in row '+(i+2)+'. Use tabs if your notes contain commas.')
  const r=Object.fromEntries(header.map((k,j)=>[k,cells[j]||'']))
  const g=copy.find(g=>g.gw===week&&name(g.h)===name(r.home)&&name(g.a)===name(r.away))
  if(!g||seen.has(g.id))throw Error('Check the fixture or duplicate on row '+(i+2))
  seen.add(g.id)
  const odds=[r.h,r.d,r.a]
  if(odds.some(Boolean)){
   if(g.lock||g.ko<=now)throw Error('Remove prices from closed or locked fixtures.')
   if(!r.book||!odds.every(o=>Number(o)>1&&Number(o)<=1001))throw Error('Include book and all three decimal prices for '+g.h+'.')
   g.lines=[[r.book,...odds.map(Number)]];g.stamp=at;delete g.url
  }
  if(r.news){g.news=r.news;g.newsAt=at;delete g.newsUrl}
  for(const [field,v] of [['score',[r.hg,r.ag]],['xg',[r.hxg,r.axg]]] as const){
   if(!v.some(Boolean))continue
   if(g.ko>now||!v.every(o=>o&&Number(o)>=0&&Number(o)<51&&(field==='xg'||Number.isInteger(+o))))throw Error('Check '+field+' and kick-off on row '+(i+2))
   g[field]=v.map(Number)
  }
 }
 if(JSON.stringify(copy)===JSON.stringify(games))throw Error('No changed values found.')
 return copy
}
