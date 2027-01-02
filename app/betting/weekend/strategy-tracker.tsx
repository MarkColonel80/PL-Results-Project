"use client";

import {OddsComparison,upcomingPrices} from "./odds-comparison";
import {useState} from "react";
import data from "../../../data/forward-trial.json";
import comparisonData from "../../../data/forward-best.json";
import update from "../../../data/weekend-2026-12-24-update.json";
import {keys,names,summary,actual,net,decide,type Entry,type Trial,type Strategy,type BestBook,type BestQuote} from "../../../lib/strategy-trial";
import styles from "./strategy-tracker.module.css";

const trial=data as unknown as Trial;
const scores=new Map(trial.results.map(r=>[r.id,r]));
const rounds=Array.from(new Set(trial.entries.map(e=>e.round))).sort((a,b)=>b-a);
const comparison=comparisonData as unknown as BestBook;
const bestTrial={...comparison,results:trial.results};
const reference=new Map(trial.entries.map(e=>[e.id,e]));
const totals=(source:Trial)=>keys.map(k=>({k,...summary(source,k)}));
const benchmarkStats=totals(trial),bestStats=totals(bestTrial);
const fmtBook=(book:string)=>book==="Betfair"?"Betfair*":book;
const pct=(n:number)=> (100*n).toFixed(1)+"%";
const units=(n:number)=> (n>0?"+":"")+n.toFixed(2)+"u";
const time=(s:string)=>new Intl.DateTimeFormat("en-GB",{weekday:"short",day:"numeric",month:"short",hour:"2-digit",minute:"2-digit",timeZone:"Europe/London"}).format(new Date(s));
const descriptions={
 research:"The saved 24-match and Venue8 research forecast uses team performance independently of prices.",
 blend:"80% bookmaker probabilities after removing the margin, plus 20% from the team model using ratings, rest, results and expected goals.",
 draw:"Increase the bookmaker’s draw probability by 10% relative to its starting value, then rescale all three probabilities to 100%."
};

type Review=typeof update.entries[number];
const minPrice=(p:number)=>p>0?(Math.ceil(105/p-1e-10)/100).toFixed(2):"—";
const resultPct=(v:number)=>(v>0?"+":"")+(100*v).toFixed(2)+"%";
const originalBest=new Map(comparison.entries.map(e=>[e.id,e]));
function BookTable({q,side}:{q:BestQuote;side:number}){
 const ordered=[...q.offers].sort((a,b)=>b.odds[side]-a.odds[side]);
 return <details className={styles.books}>
  <summary>Compare all {q.offers.length} bookmakers</summary>
  <div className="tablewrap"><table aria-label="Captured decimal prices">
   <thead><tr><th>Bookmaker</th><th>Home</th><th>Draw</th><th>Away</th></tr></thead>
   <tbody>{ordered.map(row=><tr key={row.book}><td>{fmtBook(row.book)}</td>
    {row.odds.map((v,i)=><td key={i}>{v===q.odds[i]?<b className={styles.flag}>{v.toFixed(2)}</b>:v.toFixed(2)}</td>)}
   </tr>)}</tbody>
  </table></div>
  <p>Highest prices in bold. For ties we prefer William Hill, then a fixed order with Betfair last. {q.book==="BettingScout"?"Sportsbook prices only. Exchanges excluded.":"*Betfair terms and any commission are unverified."}</p>
 </details>;
}

function Match({e,k,now,review,fixed}:{e:Entry;k:Strategy;now:number|null;review?:Review;fixed?:boolean}){
 const r=scores.get(e.id),f=e.forecasts[k],q=e.quote;
 const panel=q&&"offers" in q?q as BestQuote:null;
 const ref=reference.get(e.id),original=ref?.forecasts[k];
 const label=[e.home,"Draw",e.away];
 const old=originalBest.get(e.id);
 const was=old?.forecasts[k];
 const wh=review?.quote.offers.find(o=>o.book==="William Hill");
 const same=original&&review?decide(original.p,review.quote.odds):null;
 const book=f&&q?panel?.books[f.side]??q.book:"";
 const qualifiedOnlyHere=panel&&f?.take&&original&&!original.take;
 const newPick=panel&&f?.take&&original?.take&&f.side!==original.side;
 const ended=!!r||(now!==null&&now>=Date.parse(e.kickoff));
 const outcome=r? r.hg+"–"+r.ag : ended?"Awaiting result":"";
 const pick=f&&q&&(f.take||review)?label[f.side]+" @ "+q.odds[f.side].toFixed(2):f?"Pass":"No entry";
 return <details className={styles.match+(review?" "+styles.preview:"")}>
  <summary>
   <span><b>{e.home} v {e.away}</b><small>{time(e.kickoff)}{outcome&&" · "+outcome}</small></span>
   <span className={f?.take?styles.flag:styles.quiet}>{pick}{review&&f?<small>{f.take?"Qualifies":"Pass"} · {fmtBook(book)}</small>:f?.take&&<small>{fmtBook(book)}{qualifiedOnlyHere?" · New qualifier":newPick?" · Pick changed":""}</small>}</span>
   <span>{f?resultPct(f.ev):"—"}</span>
   <span>{review&&f?minPrice(f.p[f.side]):!f?.take?"—":r?<b className={actual(r)===f.side?"positive":"negative"}>{units(net(e,k,r))}</b>:ended?"Pending":"Open"}</span>
  </summary>
  <div className={styles.body}>
   {f&&q&&e.market?<><div className={styles.grid}>
    <b>Outcome</b><b>Home</b><b>Draw</b><b>Away</b>
    <span>Model</span>{f.p.map((p,i)=><span key={i}>{pct(p)}</span>)}
    {review&&original&&<><span>Tue model</span>{original.p.map((p,i)=><span key={i}>{pct(p)}</span>)}</>}
    {wh&&<><span>WH latest</span>{wh.odds.map((v,i)=><span key={i}>{v.toFixed(2)}</span>)}</>}
    <span>{review?(fixed?"WH initial fair":"WH latest fair"):"WH fair"}</span>{e.market.map((p,i)=><span key={i}>{pct(p)}</span>)}
    {panel&&ref?.quote&&<><span>WH initial</span>{ref.quote.odds.map((v,i)=><span key={i}>{v.toFixed(2)}</span>)}</>}
    <span>{panel?"Best price":"Price"}</span>{q.odds.map((v,i)=><span key={i}>{v.toFixed(2)}</span>)}
    {review&&old?.quote&&<><span>Tue best</span>{old.quote.odds.map((v,i)=><span key={i}>{v.toFixed(2)}</span>)}</>}
    {review&&<><span>Min for 5%</span>{f.p.map((p,i)=><span key={i}>{minPrice(p)}</span>)}</>}
    {panel&&<><span>Offered by</span>{panel.books.map((v,i)=><span key={i} className={styles.provider}>{fmtBook(v)}</span>)}</>}
    <span>Est. return</span>{q.odds.map((v,i)=><span key={i}>{pct(f.p[i]*v-1)}</span>)}
    {r&&<><span>Avg close</span>{[0,1,2].map(i=><span key={i}>{r.close?.[i]?.toFixed(2)??"—"}</span>)}</>}
   </div>
   {review&&<><p><b>Tuesday’s simulation</b> · {!was||!old?.quote?"No recorded price":was.take?label[was.side]+" @ "+old.quote.odds[was.side].toFixed(2):"Pass"}
    {same&&<> · With Tuesday’s probabilities at the latest prices, {same.take?label[same.side]+" qualifies":"pass"} ({resultPct(same.ev)}).</>}</p>
    <p><b>{e.home}</b> · {review.news.home}<br/><b>{e.away}</b> · {review.news.away}</p>
    <p>{review.news.schedule}</p>
   </>}
   {panel&&<><BookTable q={panel} side={f.side}/>
    {!review&&ref?.quote&&original&&<p>William Hill at {time(ref.quote.observedAt)} UK · {original.take?label[original.side]+" @ "+ref.quote.odds[original.side].toFixed(2):"Pass"} · Best estimated return {pct(original.ev)}</p>}
   </>}
   <p><a href={q.source} target="_blank" rel="noreferrer">{q.book} comparison ↗</a> · Read {time(q.observedAt)} UK · {review?"News checked "+time(review.news.checkedAt):"Frozen "+time(e.recorded)} UK</p>
   {r&&<p>{r.source?<a href={r.source} target="_blank" rel="noreferrer">Football-Data closing averages ↗</a>:"Closing prices unavailable"} · Recorded {time(r.recorded)} UK</p>}
   {!ended&&<a href={"#fixture-"+e.id}>See full fixture review ↓</a>}</>:e.reason}
  </div>
 </details>;
}

function Latest({entries,k,setK,now}:{entries:Review[];k:Strategy;setK:(key:Strategy)=>void;now:number|null}){
 const [fixed,setFixed]=useState(false),[only,setOnly]=useState(false);
 const hasBaseline=entries.every(e=>reference.get(e.id)?.market&&keys.every(key=>reference.get(e.id)?.forecasts[key]));
 const rows=entries.map(review=>{
  const initial=reference.get(review.id)!;
  const e:Entry={...review};
  if(fixed&&hasBaseline){
   e.market=initial.market;
   e.forecasts={};
   for(const key of keys){
    const f=initial.forecasts[key];
    if(f)e.forecasts[key]=decide(f.p,review.quote.odds);
   }
  }
  return {e,review};
 });
 const ranked=rows.filter(({e})=>e.forecasts[k]).sort((a,b)=>b.e.forecasts[k]!.ev-a.e.forecasts[k]!.ev);
 const qualified=ranked.filter(({e})=>e.forecasts[k]?.take);
 const count=entries.map(e=>e.quote.offers.length);
 const range=Math.min(...count)===Math.max(...count)?String(count[0]):Math.min(...count)+"–"+Math.max(...count);
 return <>
  <div className={styles.compare}>
   {hasBaseline?<div className={styles.tabs} role="group" aria-label="Model probabilities">
    <button aria-pressed={!fixed} onClick={()=>setFixed(false)}>Latest model</button>
    <button aria-pressed={fixed} onClick={()=>setFixed(true)}>Tuesday model</button>
   </div>:<b>Latest prices · Tuesday’s trial has no recorded odds</b>}
   <span>GW{update.round} · {time(entries[0].quote.observedAt)} UK · {range} bookmakers</span>
  </div>
  <div className={styles.options}>{keys.map(key=>{
   const n=rows.filter(({e})=>e.forecasts[key]?.take).length;
   return <button key={key} aria-pressed={k===key} onClick={()=>setK(key)}>
    <b>{names[key]}</b><strong>{n} qualifying</strong>
    <small>{rows.filter(({e})=>e.forecasts[key]).length} matches priced</small>
   </button>;
  })}</div>
  <p>{descriptions[k]} {fixed&&hasBaseline?"Tuesday’s probabilities are held fixed against the latest prices.":"Market inputs use the latest William Hill prices shown here. Team form and research probabilities are unchanged."} Team news is shown for context. These estimates do not change the recorded simulations.</p>
  <div className={styles.note}><strong>One outcome per match · 5% minimum estimated return</strong><span>Line-ups pending · prices may change · no stakes recorded</span></div>
  <div className={styles.tools}>
   <strong aria-live="polite">{qualified.length} of {ranked.length} qualify</strong>
   <label><input type="checkbox" checked={only} onChange={ev=>setOnly(ev.target.checked)}/> Qualifying only</label>
  </div>
  <div className={styles.labels}><span>Fixture · UK time</span><span>Best outcome by return</span><span>Est. return</span><span>Min odds</span></div>
  {(only?qualified:ranked).map(({e,review})=><Match key={String(fixed&&hasBaseline)+k+e.id} e={e} review={review} fixed={fixed&&hasBaseline} k={k} now={now}/>)}
  {only&&!qualified.length&&<p>No prices meet the cutoff for this strategy.</p>}
  <small>Min odds is the lowest two-decimal price that meets 5% for the outcome shown. Open a match for all prices, team news and sources. The highest return can still be negative. A model edge remains unproven.</small>
 </>;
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

export default function StrategyTracker({now,active}:{now:number|null;active?:{fixture_id:number;kickoff_time:string;market_snapshot_at:string|null;home_team:string;away_team:string}[]}){
 const [k,setK]=useState<Strategy>("blend"),[round,setRound]=useState(rounds[0]);
 const [history,setHistory]=useState(false),[only,setOnly]=useState(false);
 const [best,setBest]=useState(true);
 const [latest,setLatest]=useState(true);
 const upcoming=update.entries.filter(e=>now!==null&&now<Date.parse(e.kickoff)&&!scores.has(e.id)&&reference.has(e.id)&&
  active?.some(f=>f.fixture_id===e.id&&f.home_team===e.home&&f.away_team===e.away&&
   Date.parse(f.kickoff_time)===Date.parse(e.kickoff)&&Date.parse(f.market_snapshot_at??"")===Date.parse(e.quote.observedAt)));
 const marketRows=upcomingPrices(active,now).filter(e=>!scores.has(e.id)&&reference.get(e.id)?.round===19);
 const showMarket=latest&&!history&&marketRows.length>0;
 const showLatest=latest&&upcoming.length>0&&!history&&!showMarket;
 const stats=best?bestStats:benchmarkStats;
 const rows=(best?bestTrial:trial).entries.filter(e=>e.round===round);
 const priced=rows.filter(e=>e.forecasts[k]).length;
 const baseline=trial.entries.filter(e=>e.round===round&&e.forecasts[k]?.take).length;
 const count=new Set(comparison.entries.filter(e=>e.round===round).flatMap(e=>e.quote?.offers.map(o=>o.book)??[])).size;
 const qualified=rows.filter(e=>e.forecasts[k]?.take);
 const visible=only?qualified:rows;
 const s=stats.find(x=>x.k===k)!;
 return <section className={"card "+styles.trial} id="strategies" aria-label="Strategy tracker">
  <div className={styles.top}><div><small>2026/27 · SIMULATIONS ONLY</small><h2>Strategy tracker</h2><a href="/betting/formbook">Open Formbook</a></div>
   <div className={styles.tabs}>
    {marketRows.length>0&&<button aria-pressed={showMarket} onClick={()=>{setLatest(true);setHistory(false)}}>GW19 odds</button>}
    {marketRows.length===0&&upcoming.length>0&&<button aria-pressed={showLatest} onClick={()=>{setLatest(true);setHistory(false)}}>Latest odds</button>}
    <button aria-pressed={!history&&!showLatest&&!showMarket} onClick={()=>{setLatest(false);setHistory(false)}}>From GW16</button><button aria-pressed={history} onClick={()=>setHistory(true)}>Backtest</button></div>
  </div>
  {history?<Backtest/>:showMarket?<OddsComparison entries={marketRows}/>:showLatest?<Latest entries={upcoming} k={k} setK={setK} now={now}/>:<>
   <div className={styles.compare}>
    <div className={styles.tabs} role="group" aria-label="Price comparison">
     <button aria-pressed={best} onClick={()=>setBest(true)}>Best prices</button>
     <button aria-pressed={!best} onClick={()=>setBest(false)}>William Hill</button>
    </div>
    <span>{best?count+" bookmakers in GW"+round+" · before fees":"Original William Hill prices"}</span>
   </div>
   <small>Cumulative simulations from GW16 · only priced games count</small>
   <div className={styles.options}>{stats.map(x=><button key={x.k} aria-pressed={k===x.k} onClick={()=>setK(x.k)}>
    <b>{names[x.k]}</b><strong>{x.bets?units(x.profit):"—"}</strong>
    <small>{x.pending} open · {x.bets} settled · {x.roi===null?"ROI pending":pct(x.roi)+" ROI"}</small>
   </button>)}</div>
   <p>{descriptions[k]} Each strategy simulates one unit on the highest estimated return of at least 5% per match. These trials run separately from reviewed paper bets.</p>
   <details className={styles.info}><summary>{s.scored? s.wins+" wins from "+s.bets+" settled bets · "+s.scored+" forecasts scored":"No settled results yet"} · Scoring and rules</summary>
    <p>Season totals include every tracked round from GW16. Research uses the original 15-match league baseline until 31 December 2026 and the replacement 60-match baseline for new captures from 1 January 2027; recorded entries are unchanged. A pass carries no stake. ROI uses settled stakes only. Estimated return is model probability × decimal price − 1. A large estimate can reflect model error.</p>
    <p>Both clubs need at least four matches at the relevant venue. The model probabilities stay fixed when switching prices. The market reference for both views is the original William Hill snapshot without the margin.</p>
    <p>Best prices uses the highest named price for each result from one pre-match comparison, then picks one outcome per fixture and strategy. At least two bookmakers are required. The GW16 comparison was collected after the original prices. Future weeks use a single capture. Missing prices are skipped.</p>
    <p>Views are scored separately. A win returns the saved price minus one unit, before fees. Losses cost one unit. Average closing odds are for comparison only. Results are updated weekly.</p>
    <p>Brier score across all priced, completed fixtures, including passes. Lower is better.</p>
    <b>{names[k]} {s.brier?.toFixed(5)??"—"} · William Hill {s.market?.toFixed(5)??"—"} · {s.scored} matches</b>
   </details>
   <div className={styles.tools}>
    <select aria-label="Strategy gameweek" value={round} onChange={e=>setRound(Number(e.target.value))}>{rounds.map(n=><option value={n} key={n}>GW{n}</option>)}</select>
    <strong aria-live="polite">{priced?qualified.length+" qualifying · ":"No verified benchmark · "}{priced}/{rows.length} priced</strong>
    <label><input type="checkbox" checked={only} onChange={e=>setOnly(e.target.checked)}/> Qualifying only</label>
   </div>
   {best&&priced>0&&<div className={styles.note}><strong>{qualified.length} qualify at best prices · {baseline} at William Hill</strong><span>* Betfair prices exclude any commission. Availability and terms may change.</span></div>}
   <div className={styles.labels}><span>Fixture · UK time</span><span>Simulated pick</span><span>Best est. return</span><span>Net</span></div>
   {visible.map(e=><Match key={String(best)+k+e.id} e={e} k={k} now={now}/>)}
   {!visible.length&&<p>{priced?"No qualifying entries for this strategy and round.":"No prices were captured for this trial round."}</p>}
   <small>Expand a fixture to see prices, probabilities, sources and UK capture times. These are saved comparisons. Live prices may differ.</small>
  </>}
 </section>;
}

