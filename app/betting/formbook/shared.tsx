import {avg,sum,top,sides,stats,type Row} from './lib/engine'
import {names,Dot,Kit,short} from './graphics'
import {ChevronRight,Equal,TriangleAlert,Star,Info} from 'lucide-react'
export const pct=(v:number,n=1)=>Number.isFinite(v)?(v*100).toFixed(n)+'%':'—'
export const dec=(v:number,n=2)=>Number.isFinite(v)?v.toFixed(n):'—'
export const signed=(v:number,f=pct)=>(v>0?'+':'')+f(v)
export const date=(d:string)=>new Date(d.slice(0,10)+'T12:00Z').toLocaleDateString('en-GB',{day:'numeric',month:'short',timeZone:'UTC'})
export const stamp=(s?:string)=>s?new Date(s).toLocaleString('en-GB',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit',timeZone:'Europe/London'}):'Unknown'
export const pick=(r:Row,i:number)=>[short(r.h),'Draw',short(r.a)][i]||'—'
export const label=['Home','Draw','Away']
export const modelOptions=names.slice(0,3).map((n,i)=>[i,n])
export function ranked(rows:Row[],now:string,model=-1){
 return rows.flatMap(r=>{
 if(r.ko<=now||r.score||r.hold)return []
 const b=sides.filter(i=>(model===-1||i===model)&&r.bets[i].take)
 return sides.map(side=>{
 const ms=b.filter(i=>r.bets[i].side===side)
 return {r,side,ms,ev:avg(ms.map(i=>r.bets[i].ev)),p:avg(ms.map(i=>r.probs[i][side]))}
 }).filter(x=>x.ms.length)
 }).sort((a,b)=>b.ms.length-a.ms.length||b.ev-a.ev)
}
export function Best({list,open,all=false,more}:{list:ReturnType<typeof ranked>,open:(r:Row)=>void,all?:boolean,more?:()=>void}){
 return <section className="card best"><div className="between"><h2><Star className="green" size={20} strokeWidth={2.2}/>Best bets</h2>{!all&&<button className="link" onClick={more}>View all ({list.length})</button>}</div>
 <div className="bestrow cap"><span>Selection</span><span>Odds</span><span>Est. EV</span></div>
 {list.slice(0,all?undefined:3).map(({r,ms,side,ev,p})=><button className="bestrow" onClick={()=>open(r)} key={r.id+'-'+side}>
 <span className="inline">{side===1?<span className="draw"><Equal size={20}/></span>:<Kit size={33} team={side===0?r.h:r.a}/>}<span><b>{pick(r,side)}{side!==1?' win':''}</b><small>{short(r.h)} v {short(r.a)}</small>{all&&<small>{ms.map(i=>names[i]).join(' + ')} · {pct(p)} chance · {r.books[side]}</small>}</span></span><b>{dec(r.odds[side])}</b><span className="betedge"><span className="tag positive">{signed(ev)}</span><small>{ms.length}/3 models</small></span></button>)}
 {!list.length&&<p>No upcoming selections meet the current filters. Check prices and earlier results.</p>}
 <small className="foot"><Info size={15}/> Ranked by model agreement, then mean EV</small></section>
}
export function bias(rows:Row[],i:number){
 const eligible=rows.filter(r=>r.probs[i].length&&r.probs[3].length)
 const bets=eligible.filter(r=>r.bets[i].take)
 return sides.map(k=>{
 const n=bets.filter(r=>r.bets[i].side===k).length
 const fav=eligible.filter(r=>top(r.probs[i])===k).length
 const market=avg(eligible.map(r=>r.probs[3][k]))
 const delta=n/bets.length-market
 const favGap=fav/eligible.length-eligible.filter(r=>top(r.probs[3])===k).length/eligible.length
 return {n,total:bets.length,delta,market,fav,count:eligible.length,flag:bets.length>=3&&delta>=.2,skew:eligible.length>=5&&favGap>=.2}
 })
}
export function Diagnostics({rows}:{rows:Row[]}){
 return <section className="card pad"><h2><TriangleAlert size={19} color="#d68017"/>Bias watch</h2><p>Each cell shows favourites / value picks. A flag means the share exceeds the market by 20 percentage points or more.</p>
 <div className="scroll"><table><thead><tr><th>Model</th>{label.map(x=><th key={x}>{x}</th>)}<th>Value picks</th></tr></thead><tbody>{sides.map(i=><tr key={i}><td><Dot i={i}/>{names[i]}</td>{bias(rows,i).map((v,k)=><td key={k}><span className={v.flag||v.skew?'tag warn':''}>{v.fav} / {v.n}{v.flag?' · picks':v.skew?' · favourites':''}</span></td>)}<td>{bias(rows,i)[0].total}</td></tr>)}</tbody></table></div>
 <p>Market mix · {bias(rows,0).map((v,i)=>label[i]+' '+pct(v.market)).join('  /  ')}. Pick shares use mean no-margin probabilities as the benchmark. Favourites use bookmaker favourites. Minimum samples are three picks and five forecasts. A flag prompts a review and does not establish bias.</p></section>
}
export function Compare({rows}:{rows:Row[]}){
 return <section className="card pad"><h2>Model comparison</h2><p>Same scored matches for each model. Lower Brier scores and log losses are better.</p>
 <div className="scroll"><table><thead><tr>{['Model','Games','Accuracy','Brier','Log loss','Bets','Won','Profit','ROI'].map(n=><th key={n}>{n}</th>)}</tr></thead><tbody>{names.map((name,i)=>{
 const s=stats(rows,i)
 return <tr key={i}><td><Dot i={i}/>{name}</td><td>{s.n}</td><td>{pct(s.accuracy)}</td><td>{dec(s.brier,4)}</td><td>{dec(s.loss,4)}</td>{i===3?<td colSpan={4}>Market benchmark</td>:<><td>{s.bets}</td><td>{s.wins}</td><td>{s.bets?signed(s.profit,dec)+'u':'—'}</td><td>{signed(s.roi)}</td></>}</tr>
 })}</tbody></table></div></section>
}
export function Calibration({rows,i}:{rows:Row[],i:number}){
 const obs=rows.filter(r=>r.score&&r.probs.every(p=>p.length)&&r.odds.length).flatMap(r=>r.probs[i].map((p,k)=>({p,y:Number(k===r.result)})))
 return <section className="card pad"><h2>Calibration · {names[i]}</h2><p>Home, draw and away probabilities grouped by forecast chance. Each match contributes three outcomes.</p>
 <div className="scroll"><table><thead><tr>{['Band','Outcomes','Predicted','Observed','Gap'].map(h=><th key={h}>{h}</th>)}</tr></thead><tbody>{Array.from({length:10},(_,k)=>{
 const bin=obs.filter(x=>Math.min(9,Math.floor(x.p*10))===k),p=avg(bin.map(x=>x.p)),o=avg(bin.map(x=>x.y))
 return bin.length?<tr key={k}><td>{k*10}–{k*10+10}%</td><td>{bin.length}</td><td>{pct(p)}</td><td>{pct(o)}</td><td>{signed((o-p)*100,n=>dec(n,1))} pp</td></tr>:null
 })}</tbody></table></div>{!obs.length&&<p>No scored matches yet.</p>}</section>
}
export function FixtureTable({rows,i,open,log=false,now}:{rows:Row[],i:number,open:(r:Row)=>void,log?:boolean,now:string}){
 return <div className="scroll"><table className={log?'matches logged':'matches upcoming'}><thead><tr>{[log?'GW':'Kick-off','Fixture',log?'Score':'Model H / D / A',log?'Favourite':'Best odds 1 / X / 2',log?'Pick':'Value pick',log?'Profit':'Confidence',''].map(x=><th key={x}>{x}</th>)}</tr></thead>
 <tbody>{rows.map(r=>{
 const p=r.probs[i],b=r.bets[i],confidenceSide=b.take?b.side:top(p),c=p[confidenceSide],high=c>=.6,mid=c>=.45
 return <tr key={r.id} onClick={()=>open(r)}><td>{log?'GW '+r.gw:<>{date(r.ko)}<small>{r.ko.slice(11)}</small></>}</td>
 <td><button className="match"><span><Kit team={r.h}/>{short(r.h)}</span><span><Kit team={r.a}/>{short(r.a)}</span></button></td>
 {log?<><td><b>{r.score?.join(' – ')||'Pending'}</b></td><td>{pick(r,top(p))}</td><td>{b.take?pick(r,b.side)+' @ '+dec(r.odds[b.side]):p.length&&r.odds.length?'Pass':'Unpriced'}</td><td>{b.take&&r.score?<span className={b.profit>0?'green':'negative'}>{signed(b.profit,dec)}u</span>:'—'}</td></>:<>
 <td>{p.length?<div className="probs"><div className="between">{p.map((v,k)=><span key={k}>{pct(v,0)}</span>)}</div><div className="bar">{p.map((v,k)=><i key={k} style={{width:v*100+'%'}}/>)}</div></div>:r.reason||'Pending'}</td>
 <td><div className="prices">{r.odds.length?r.odds.map((o,j)=><span key={j}>{dec(o)}</span>):'Awaiting odds'}</div></td>
 <td>{r.hold?'On hold':r.ko<=now?'Closed':b.take?<><b>{pick(r,b.side)}</b><small className="green">{signed(b.ev)} EV</small></>:r.odds.length&&p.length?'Pass':'—'}</td>
 <td>{p.length?<><span className={'tag '+(high?'positive':mid?'medium':'low')}>{high?'High':mid?'Medium':'Low'} · {pct(c,0)}</span><small>{pick(r,confidenceSide)}{confidenceSide!==1?' win':''}</small></>:'—'}</td></>}
 <td><ChevronRight size={17}/></td></tr>
 })}</tbody></table>{!rows.length&&<p className="empty">No fixtures match this view.</p>}</div>
}
