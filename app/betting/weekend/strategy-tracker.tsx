"use client";

import {useState} from "react";
import data from "../../../data/forward-trial.json";
import {keys,names,summary,actual,net,type Entry,type Trial,type Strategy} from "../../../lib/strategy-trial";
import styles from "./strategy-tracker.module.css";

const trial=data as unknown as Trial;
const scores=new Map(trial.results.map(r=>[r.id,r]));
const rounds=Array.from(new Set(trial.entries.map(e=>e.round))).sort((a,b)=>b-a);
const stats=keys.map(k=>({k,...summary(trial,k)}));
const pct=(n:number)=> (100*n).toFixed(1)+"%";
const units=(n:number)=> (n>0?"+":"")+n.toFixed(2)+"u";
const time=(s:string)=>new Intl.DateTimeFormat("en-GB",{weekday:"short",day:"numeric",month:"short",hour:"2-digit",minute:"2-digit",timeZone:"Europe/London"}).format(new Date(s));
const descriptions={
 research:"The saved 24-match and Venue8 research forecast uses team performance independently of prices.",
 blend:"80% bookmaker probabilities after removing the margin, plus 20% from the team model using ratings, rest, results and expected goals.",
 draw:"Increase the bookmaker’s draw probability by 10% relative to its starting value, then rescale all three probabilities to 100%."
};

function Match({e,k,now}:{e:Entry;k:Strategy;now:number|null}){
 const r=scores.get(e.id),f=e.forecasts[k],q=e.quote;
 const label=[e.home,"Draw",e.away];
 const ended=!!r||(now!==null&&now>=Date.parse(e.kickoff));
 const outcome=r? r.hg+"–"+r.ag : ended?"Awaiting result":"";
 const pick=f&&q&&f.take?label[f.side]+" @ "+q.odds[f.side].toFixed(2):f?"Pass":"No entry";
 return <details className={styles.match}>
  <summary>
   <span><b>{e.home} v {e.away}</b><small>{time(e.kickoff)}{outcome&&" · "+outcome}</small></span>
   <span className={f?.take?styles.flag:styles.quiet}>{pick}</span>
   <span>{f?(f.ev>0?"+":"")+pct(f.ev):"—"}</span>
   <span>{!f?.take?"—":r?<b className={actual(r)===f.side?"positive":"negative"}>{units(net(e,k,r))}</b>:ended?"Pending":"Open"}</span>
  </summary>
  <div className={styles.body}>
   {f&&q&&e.market?<><div className={styles.grid}>
    <b>Outcome</b><b>Home</b><b>Draw</b><b>Away</b>
    <span>Model</span>{f.p.map((p,i)=><span key={i}>{pct(p)}</span>)}
    <span>Book, fair</span>{e.market.map((p,i)=><span key={i}>{pct(p)}</span>)}
    <span>Price</span>{q.odds.map((v,i)=><span key={i}>{v.toFixed(2)}</span>)}
    <span>Est. return</span>{q.odds.map((v,i)=><span key={i}>{pct(f.p[i]*v-1)}</span>)}
    {r&&<><span>Avg close</span>{[0,1,2].map(i=><span key={i}>{r.close?.[i]?.toFixed(2)??"—"}</span>)}</>}
   </div>
   <p><a href={q.source} target="_blank" rel="noreferrer">{q.book} comparison ↗</a> · Read {time(q.observedAt)} UK · Frozen {time(e.recorded)} UK</p>
   {r&&<p>{r.source?<a href={r.source} target="_blank" rel="noreferrer">Football-Data closing averages ↗</a>:"Closing prices unavailable"} · Recorded {time(r.recorded)} UK</p>}
   {!ended&&<a href={"#fixture-"+e.id}>See full fixture review ↓</a>}</>:e.reason}
  </div>
 </details>;
}

function Backtest(){
 return <div className={styles.archive}>
  <h3>Historical replay · GW1–15</h3>
  <p>These rules were applied after the results were known. All figures below are simulations and stay outside the forward totals.</p>
  <div className="tablewrap"><table><thead><tr><th>All 150 matches</th><th>Brier ↓</th><th>Correct</th><th>Bets</th><th>Net</th></tr></thead>
   <tbody>{[["Closing market","0.62640","70","—","—"],["Draw adjusted","0.62356","70","0","0.00u"],["80/20 form","0.62421","70","6","+12.97u"]].map(row=><tr key={row[0]}>{row.map((v,i)=><td key={i}>{v}</td>)}</tr>)}</tbody></table></div>
  <p>45 draws occurred against 36.8 expected. The draw adjustment improved probability scores but produced no qualifying bets at average closing prices. The four-match venue minimum excluded two early Hull games, leaving the 80/20 blend with <b>−0.19u from four bets</b>.</p>
  <div className="tablewrap"><table><thead><tr><th>85 saved price pairs</th><th>Brier ↓</th><th>Bets</th><th>Net</th><th>ROI</th></tr></thead>
   <tbody>{[["Saved market","0.63488","—","—","—"],["Research","0.63774","74","+21.15u","+28.6%"],["Current","0.64725","78","−1.85u","−2.4%"],["50% market + 50% research","0.63248","52","+3.04u","+5.8%"]].map(row=><tr key={row[0]}>{row.map((v,i)=><td key={i}>{v}</td>)}</tr>)}</tbody></table></div>
  <p>Only 85 eligible forecasts had prices saved before kick-off. Some quotes combined bookmakers. The research return’s approximate 95% interval spans −3.3% to +55.1%. A lasting edge remains unproven.</p>
 </div>;
}

export default function StrategyTracker({now}:{now:number|null}){
 const [k,setK]=useState<Strategy>("research"),[round,setRound]=useState(rounds[0]);
 const [history,setHistory]=useState(false),[only,setOnly]=useState(false);
 const rows=trial.entries.filter(e=>e.round===round);
 const qualified=rows.filter(e=>e.forecasts[k]?.take);
 const visible=only?qualified:rows;
 const s=stats.find(x=>x.k===k)!;
 return <section className={"card "+styles.trial} id="strategies" aria-label="Strategy tracker">
  <div className={styles.top}><div><small>2026/27 · SIMULATIONS ONLY</small><h2>Strategy tracker</h2></div>
   <div className={styles.tabs}><button aria-pressed={!history} onClick={()=>setHistory(false)}>From GW16</button><button aria-pressed={history} onClick={()=>setHistory(true)}>Backtest</button></div>
  </div>
  {history?<Backtest/>:<>
   <div className={styles.options}>{stats.map(x=><button key={x.k} aria-pressed={k===x.k} onClick={()=>setK(x.k)}>
    <b>{names[x.k]}</b><strong>{x.bets?units(x.profit):"—"}</strong>
    <small>{x.pending} open · {x.bets} settled · {x.roi===null?"ROI pending":pct(x.roi)+" ROI"}</small>
   </button>)}</div>
   <p>{descriptions[k]} Each strategy simulates one unit on the highest estimated return of at least 5% per match. These trials run separately from reviewed paper bets.</p>
   <details className={styles.info}><summary>{s.scored? s.wins+" wins from "+s.bets+" settled bets · "+s.scored+" forecasts scored":"No settled results yet"} · Scoring and rules</summary>
    <p>Season totals include every tracked round from GW16. A pass carries no stake. ROI uses settled stakes only. Estimated return is model probability × decimal price − 1. A large estimate can reflect model error.</p>
    <p>Both clubs need at least four matches at the relevant venue. Each snapshot uses one William Hill comparison, frozen before kick-off. Prices may change. Unavailable quotes are skipped. Results and average closing odds are added during the weekly refresh.</p>
    <p>Brier score across all priced, completed fixtures, including passes. Lower is better.</p>
    <b>{names[k]} {s.brier?.toFixed(5)??"—"} · Matched bookmaker {s.market?.toFixed(5)??"—"} · {s.scored} matches</b>
   </details>
   <div className={styles.tools}>
    <select aria-label="Strategy gameweek" value={round} onChange={e=>setRound(Number(e.target.value))}>{rounds.map(n=><option value={n} key={n}>GW{n}</option>)}</select>
    <strong aria-live="polite">{qualified.length} qualifying · {rows.filter(e=>e.forecasts[k]).length}/{rows.length} priced</strong>
    <label><input type="checkbox" checked={only} onChange={e=>setOnly(e.target.checked)}/> Qualifying only</label>
   </div>
   <div className={styles.labels}><span>Fixture · UK time</span><span>Simulated pick</span><span>Best est. return</span><span>Net</span></div>
   {visible.map(e=><Match key={k+e.id} e={e} k={k} now={now}/>)}
   {!visible.length&&<p>No qualifying entries for this strategy and round.</p>}
   <small>Expand a fixture for all three probabilities, prices and timestamps. Prices are comparisons and may be unavailable to bet.</small>
  </>}
 </section>;
}
