'use client'
import {useMemo,useState,useEffect} from 'react'
import {ChartNoAxesCombined,CalendarDays,BookOpen,LayoutDashboard,SlidersHorizontal,ChevronDown,TriangleAlert,Settings2,Download,ListFilter,Info,Clock3,Plus,ChartSpline,NotepadText,Check,ChartColumn,BookOpenCheck} from 'lucide-react'
import {initial,predict,uk,sides,stats,top,sum,type State,type Row} from './lib/engine'
import {Chart,Dot,Select,Spark,short,names} from './graphics'
import {Editor,Modal} from './editor'
import {Best,FixtureTable,Calibration,Compare,Diagnostics,bias,ranked,date,dec,stamp,pct,signed,modelOptions} from './shared'
import './style.css'
import {key,validate} from './lib/storage'
import trial from './data/trial.json'
const tabs=['Dashboard','Fixtures','Models','Results log'],icons=[LayoutDashboard,CalendarDays,ChartNoAxesCombined,NotepadText]
const defaultData={state:initial,revision:0,saved:'2027-01-02T09:06Z'}
function suggested(s:State,now:string){return s.games.filter(x=>x.ko>now&&!x.score).sort((a,b)=>a.ko.localeCompare(b.ko))[0]?.gw??Math.max(...s.games.map(x=>x.gw))}
export default function Dashboard(){
 const [doc,set]=useState(defaultData),[gw,week]=useState(19),[tab,setTab]=useState(0),[now,time]=useState('2027-01-02T09:06')
 const [modal,show]=useState(''),[match,inspect]=useState<Row>(),[busy,wait]=useState(false),[status,mark]=useState(''),[metric,measure]=useState('accuracy'),[model,pickModel]=useState(0),[filter,sort]=useState('all'),[book,price]=useState('Best prices'),[range,span]=useState('all'),[betModel,setBet]=useState(-1)
 const [lens,setLens]=useState<number>()
 const s=useMemo(()=>lens?{...doc.state,window:lens}:doc.state,[lens,doc])
 function backup(){
 const url=URL.createObjectURL(new Blob([JSON.stringify(doc)],{type:'application/json'}))
 const a=document.createElement('a');a.href=url;a.download='formbook-2026-27.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)
 }
 async function restore(file?:File){
 if(!file)return
 try{
 if(file.size>2000000)throw Error('Backup too large')
 const next=validate(JSON.parse(await file.text()).state)
 if(!confirm('Replace this browser’s Formbook inputs with the backup? Current inputs will download first.'))return
 backup();await save(next,undefined,true)
 }catch(e){mark('Restore failed. '+(e as Error).message);show('')}
 }
 useEffect(()=>{
 const n=uk(new Date());time(n)
 try{
 const raw=localStorage.getItem(key)
 const d=raw?JSON.parse(raw):defaultData
 const state=validate(d.state)
 set({...d,state});week(suggested(state,n))
 if(new URLSearchParams(location.search).get('view')==='weekend')setLens(24)
 }catch{mark('Saved inputs unavailable. Showing the published snapshot.')}
 const t=setInterval(()=>time(uk(new Date())),30000);return()=>clearInterval(t)
 },[])
 async function save(state:State,newGW?:number,restoring=false){
 wait(true)
 try{
 const existing=localStorage.getItem(key)
 if(existing&&JSON.parse(existing).revision!==doc.revision)throw Error('Data changed in another tab. Reload before saving.')
 const d={revision:doc.revision+1,saved:new Date().toISOString(),state:validate(state,restoring?undefined:doc.state)}
 localStorage.setItem(key,JSON.stringify(d));setLens(undefined)
 set(d);show('');if(newGW&&state.games.some(x=>x.gw===newGW))week(newGW);else week(suggested(state,uk(new Date())));price('Best prices');mark('Gameweek saved in this browser');setTimeout(()=>mark(''),3500)
 }finally{wait(false)}
 }
 function open(r:Row){inspect(r);show('match')}
 function go(i:number){setTab(i);sort('all');span('all');price('Best prices');window.scrollTo(0,0)}
 const rows=useMemo(()=>predict(s),[s])
 const offered=useMemo(()=>book==='Best prices'?rows:predict(s,book),[s,book,rows])
 const group=rows.filter(r=>r.gw===gw),fixtures=offered.filter(r=>r.gw===gw),next=group.filter(r=>!r.score&&r.ko>now)
 const through=rows.filter(r=>r.gw<=gw&&r.score),weeks=Array.from(new Set(rows.map(r=>r.gw))).sort((a,b)=>a-b)
 const selected=through.filter(r=>range==='all'||(range==='gw'?r.gw===gw:r.gw>gw-5))
 const originalRows=selected.filter(r=>r.original).map(r=>({...r,probs:[r.original.probs]}))
 const frozen=stats(originalRows,0)
 const list=ranked(group,now),past=group.length&&!next.length
 const alert=bias(next.length?next:group,0)[2]
 const best=stats(through,0)
 const nav=<nav>{tabs.map((t,i)=>{const Icon=icons[i];return <button key={t} onClick={()=>go(i)} className={tab===i?'active':''}><Icon size={18}/>{t}</button>})}</nav>
 const chooseModel=<Select value={model} set={v=>pickModel(+v)} options={modelOptions} label="Model"/>
 const selectRange=<Select value={range} set={span} options={[['all','Season to GW'+gw],['gw','Gameweek '+gw],['last','Last 5 gameweeks']]} label="Time range"/>
 const dates=group.map(r=>r.ko.slice(0,10))
 const weekly=group.filter(r=>r.score)
 const selectWeek=<label className="weekpicker">Gameweek {gw}<ChevronDown size={22}/><select aria-label="Gameweek" value={gw} onChange={e=>{week(+e.target.value);price('Best prices');sort('all')}}>{weeks.map(w=><option key={w} value={w}>Gameweek {w}</option>)}</select></label>
 const newRound=()=>{week(Math.max(...weeks)+1);inspect(undefined);show('round')}
 function edit(){if(gw<19){week(suggested(s,now))}inspect(undefined);show('round')}
 function close(){if(!group.length)week(suggested(s,now));show('')}
 function download(){
 const raw=[['GW','Kickoff UK','Home','Away','HG','AG','HxG','AxG','Model','P home','P draw','P away','Odds H','Odds D','Odds A','Selection','EV','P&L units','Status','Notes'],...selected.flatMap(r=>sides.map(i=>[r.gw,r.ko,r.h,r.a,...r.score!,...(r.xg||['','']),names[i],...(r.probs[i].length?r.probs[i]:['','','']),...(r.odds.length?r.odds:['','','']),r.bets[i].take?['Home','Draw','Away'][r.bets[i].side]:'',dec(r.bets[i].ev,5),r.bets[i].take?dec(r.bets[i].profit):'',r.lockedAt||'Replay',r.notes||'']))]
 const csv=raw.map(row=>row.map(x=>'"'+(typeof x==='string'?x.replace(/^[=+@-]/,"'$&"):String(x)).replaceAll('"','""')+'"').join(',')).join('\r\n')
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv'}));a.download='formbook-gw'+gw+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)
 }
 const ff=fixtures.filter(r=>filter==='all'||filter==='value'&&r.bets[model].take&&!r.hold&&r.ko>now||filter==='open'&&r.ko>now||filter==='final'&&!!r.score)
 const focus=next.length?next:group
 const mainTable=<section className="card listing"><div className="between tablehead"><h2>{tab===1?'All fixtures':next.length?'Upcoming fixtures':'Gameweek results'} <span className="count">{tab===1?ff.length:focus.length}</span></h2>
 <div className="inline controls">{tab===1&&<><Select value={filter} set={sort} label="Fixture filter" options={[['all','All matches'],['value','Value only'],['open','Upcoming'],['final','Completed']]}/><Select value={book} set={price} label="Price view" options={Array.from(new Set(['Best prices',...group.flatMap(r=>r.lines.map(l=>String(l[0])))] )).map(b=>[b,b])}/></>}{chooseModel}</div></div>
 <FixtureTable rows={tab===1?ff:focus} i={model} now={now} open={open} log={!!past&&tab!==1}/>
 <div className="tablefoot between"><small>{past?'Click any match for details.':'Confidence shows the pick’s chance, or the favourite’s on a pass.'}</small>{tab===0&&<button className="link" onClick={()=>go(1)}>All fixtures</button>}</div></section>
 return <div className="formbook">
 <header><div className="wrap top"><button className="brand" onClick={()=>go(0)}><svg width="32" height="32" viewBox="0 0 40 40"><path fill="#37e4ab" d="M10 3H40L35 12H5ZM5 17H30L25 26H0ZM0 31H15L10 40H0Z"/></svg>Formbook</button>{nav}<div className="league"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><path d="m12 7 5 3-2 6H9l-2-6Z" fill="currentColor"/><path d="M12 7V2M7 10 3 8M17 10 21 8M15 16 18 20M9 16 6 20"/></svg>Premier League <span>26/27</span></div></div></header>
 <div className="wrap dashboardbody">
 <div className="between heading"><div className="inline title">{selectWeek}{dates.length>0&&<span className="dates"><CalendarDays size={17}/>{date(dates[0])} – {date(dates.at(-1)!)} {dates[0].slice(0,4)}</span>}</div>
 <div className="inline actions"><button className="configuration" onClick={()=>show('rules')}><Settings2 size={17}/>{s.window}-match form</button><button className="primary" onClick={edit}><SlidersHorizontal size={17}/><span>Update <span className="hideSmall">{gw<19?"current week":"gameweek"}</span></span></button></div></div>
 <div className="modebar"><div className="switch"><button aria-pressed={s.window===24} onClick={()=>setLens(24)}>Weekend · 24</button><button aria-pressed={s.window===60} onClick={()=>setLens(60)}>Formbook · 60</button></div><small>Team matches · Both use a 60-match league baseline</small><button className="link" onClick={()=>show('files')}>Backup &amp; restore</button></div>
 {status&&<div className="notice">{status}</div>}
 {tab===0&&<>
 <div className="metrics">{names.map((name,i)=>{
 const v=stats(through,i)
 const trail=weeks.filter(w=>w<=gw&&through.some(g=>g.gw===w)).map(w=>stats(through.filter(r=>r.gw<=w),i))
 return <button className="card metric" onClick={()=>{measure(i===3?'market':'accuracy');pickModel(i===3?1:i);go(2)}} key={name}><span className="metricname"><Dot i={i}/>{name}</span><div className="between"><strong>{pct(v.accuracy)}</strong><Spark data={trail.map(r=>r.accuracy)} i={i}/></div><small>Accuracy <i/> Brier {dec(v.brier,3)}</small></button>
 })}</div>
 <div className="panels"><Chart rows={through}/>{!past?<Best list={list} open={open} more={()=>{setBet(-1);show('bets')}}/>:<section className="card pad"><h2>Gameweek review</h2><p>{weekly.length} scores · {stats(weekly,0).n} comparable forecasts</p>{sides.map(i=>{const v=stats(weekly,i);return <div className="between editrow" key={i}><span><Dot i={i}/>{names[i]}</span><b>{pct(v.accuracy)}</b><span>{v.bets?signed(v.profit,dec)+'u':'No bets'}</span></div>})}</section>}</div>
 {alert.flag||alert.skew?<button className="alert" onClick={()=>show('bias')}><TriangleAlert size={19}/><span><b>Bias watch</b> Research {alert.flag?'selects away wins in '+alert.n+' of '+alert.total+' value picks. The market implies '+pct(alert.market)+' away wins.':'favours away wins much more often than the market.'}</span><strong>Review</strong></button>:null}
 {mainTable}
 <Compare rows={through}/>
 </>}
 {tab===1&&<>{mainTable}<Diagnostics rows={focus}/><div className="between controls"><p>Team news, prices and result inputs are available inside each fixture.</p>{Math.max(...weeks)<38&&<button className="outline" onClick={newRound}><Plus size={16}/>New gameweek</button>}</div></>}
 {tab===2&&<><div className="between sectiontitle"><h2>Model analysis</h2><div className="inline controls">{selectRange}<button className="outline" onClick={()=>show('rules')}>Method</button></div></div>
 <Evidence/><Compare rows={selected}/><Chart rows={selected}/><Diagnostics rows={selected}/><div className="between sectiontitle"><h2>Forecast reliability</h2><Select options={names.map((n,i)=>[i,n])} value={metric==='market'?3:model} label="Calibration model" set={v=>{measure(+v===3?'market':'accuracy');if(+v!==3)pickModel(+v)}}/></div><Calibration rows={selected} i={metric==='market'?3:model}/>
 <section className="card pad"><h2>Form window comparison</h2><p>Unfrozen matches only, with the same prices and eligibility rules.</p>{[24,60].map(w=><Comparison key={w} w={w} s={s} ids={selected.filter(x=>!x.lock).map(x=>x.id)}/>)}</section></>}
 {tab===3&&<><div className="between sectiontitle"><h2>Results log</h2><div className="inline controls">{selectRange}{chooseModel}<button className="outline" onClick={download}><Download size={16}/>CSV</button></div></div>
 <section className="card pad"><h2>Saved forecasts</h2><p>Original Research · {frozen.n} matches · {pct(frozen.accuracy)} accuracy · Brier {dec(frozen.brier,4)} · Log loss {dec(frozen.loss,4)}. Open a result for its saved probabilities.</p>
 {selected.some(r=>r.lock)&&<><h3>Site forecasts locked before kick-off</h3><Compare rows={selected.filter(r=>r.lock)}/></>}
 <h3 className="section">Original best-price trial</h3><p>Frozen separately from the replay. GW16 recorded ten priced matches. GW17–19 remain unpriced in the original trial.</p>
 {sides.map(i=>{const picks=trial.filter(x=>+x[i+3]>=0&&selected.some(r=>r.gw===x[2]&&r.h===x[0]&&r.a===x[1]))
 const net=sum(picks.map(x=>{const r=selected.find(r=>r.gw===x[2]&&r.h===x[0]&&r.a===x[1])!;return r.result===x[3+i]?(x[6] as number[])[r.result]-1:-1}))
 return <div className="between editrow" key={i}><span><Dot i={i}/>{names[i]}</span><span>{picks.length} bets · {picks.length?signed(net,dec)+'u':'—'}</span></div>})}</section>
 <section className="card listing"><div className="tablehead between"><h2>Season replay <span className="count">{selected.length}</span></h2><small>{selected.filter(r=>r.lock).length} locked forecasts</small></div><FixtureTable rows={[...selected].reverse()} i={model} open={open} log now={now}/></section></>}
 <footer className="between"><small>2026/27 replay · {best.n} matched forecasts · {s.threshold}% EV threshold · 1 unit per pick</small><button className="link" onClick={()=>show('rules')}>Data &amp; methods</button><small>Updated {stamp(doc.saved)} UK</small></footer>
 </div>
 {modal==='files'&&<Modal title="Backup & restore" close={close}><div className="inner"><p>The original snapshot is published on PL Data Hub. Updates you save here stay in this browser. Export your inputs, settings, notes and locked forecasts to move to a different device. The separate ChatGPT Site has its own saved state.</p><button className="primary" onClick={backup}>Download backup</button><label>Restore from a Formbook backup<input type="file" accept=".json,application/json" onChange={e=>restore(e.target.files?.[0])}/></label></div></Modal>}
 {modal==='bets'&&<Modal title="Gameweek shortlist" close={close}><div className="inner"><Select label="Bet model" options={[[-1,'All models'],...modelOptions]} value={betModel} set={v=>setBet(+v)}/><p>At least {s.threshold}% estimated return per qualifying model. Recheck prices and line-ups. High EV can reflect a low-probability long shot.</p><Best all list={ranked(group,now,betModel)} open={open}/></div></Modal>}
 {modal==='bias'&&<Modal title={'Gameweek '+gw} close={close}><div className="inner"><Diagnostics rows={focus}/><Evidence/><p>A favourite has the highest predicted probability. A value pick maximises probability × odds − 1 and clears your threshold. They can point to different teams.</p></div></Modal>}
 {modal==='rules'&&<Modal title="Data & methods" close={close}><div className="inner copy"><h3>2026/27 season replay</h3><p>Figures use the selected gameweek and earlier results, one unit per qualifying pick. Accuracy measures the most likely result. Brier is the mean sum of squared errors across all three outcomes. The chart shows cumulative simulated results. Open Results log for the original pre-match forecasts. ROI divides net profit by settled stakes.</p>
 <p>Research uses up to {s.window} matches per team since promotion, 60 league games, eight at each venue and at least four venue results. A Poisson model combines xG and capped goals. The 80/20 model mixes 80% market with 20% team form, fitted on 2019/20–2025/26 for each window. Draw adjusted multiplies the market draw probability by 1.10 and renormalises.</p>
 <h3>Pricing and selection</h3><p>GW1–18 use Football-Data opening averages for the no-margin benchmark and the best of up to six named opening quotes. GW19 uses CompareTheOdds snapshots from 2 January, with William Hill as reference. Leeds v Everton uses the earlier OddsDerby panel and its first book. The original Research scorecard uses its frozen 24-match form forecasts, including the 15-game league baseline through GW18. New panels use William Hill or the first book. Select a fixture for sources and times.</p><p>Each model gets one maximum-EV pick per fixture at {s.threshold}% or above. Consensus ranks by number of qualifying models, then average EV. The confidence label refers to the value pick or, on a pass, the favourite. High from 60%, medium from 45%. Prices can move and simulated returns exclude commission. Team news informs manual holds and leaves probabilities unchanged.</p>
 <h3>Weekly review</h3><p>Fetch updates, review prices and save. Lock a fixture to preserve its probabilities and prices. A lock is final. Enter both xG figures and scores for all ten matches to unlock the following round. Complete earlier rounds first. The weekly job and original trial remain unchanged. Use Fetch latest for updates and save them in this browser.</p>
 <p><a href="https://www.premierleague.com/en/news/4713230/seven-boxing-day-matches-confirmed-as-festive-fixtures-are-released" target="_blank" rel="noreferrer">Fixture schedule</a> · <a href="https://www.football-data.co.uk/englandm.php" target="_blank" rel="noreferrer">Football-Data</a> · <a href="https://comparetheodds.com/football/premier-league" target="_blank" rel="noreferrer">CompareTheOdds</a></p>
 <button className="primary" onClick={edit}>Update settings</button></div></Modal>}
 {(modal==='match'||modal==='round')&&<Editor key={match?.id??0} state={s} gw={match?.gw??gw} row={match} busy={busy} save={save} close={close}/>}
 </div>
}
function Comparison({w,s,ids}:{w:number,s:State,ids:number[]}){
 const all=useMemo(()=>predict({...s,window:w}),[s,w]).filter(g=>ids.includes(g.id))
 return <div className="editrow"><b>{w} matches</b><p>{[0,1].map(i=>names[i]+' Brier '+dec(stats(all,i).brier,4)).join(' · ')}</p></div>
}

function Evidence(){return <section className="card pad"><h2>Are underdogs overpriced by Research?</h2><p>Across 2,503 eligible league matches in 2019/20–2025/26, Research expected 33.1% away wins and 33.0% occurred. The gap widened when one team was a strong favourite.</p>
<div className="scroll"><table><thead><tr><th>Underdog</th><th>Games</th><th>Research</th><th>Market</th><th>Won</th></tr></thead><tbody>
<tr><td>Away</td><td>910</td><td>18.9%</td><td>14.9%</td><td>15.4%</td></tr>
<tr><td>Home</td><td>440</td><td>21.3%</td><td>16.9%</td><td>16.4%</td></tr></tbody></table></div>
<p>Diagnostic replay using 24 team games, eight at the venue and a 60-match league prior. The favourite had over 50% of the no-margin opening market. Each extra probability point adds 10 points of estimated return at odds of 10.00. These are historical estimates, separate from your trial.</p></section>}
