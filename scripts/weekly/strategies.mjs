import assert from "node:assert/strict";
import {advanceForm,predictForm} from "../../lib/forward-form.ts";
import {normalized,decide,keys,summary,verifiedDriverSource} from "../../lib/strategy-trial.ts";
const date=x=>x.slice(0,10);
const validOdds=p=>Array.isArray(p)&&p.length===3&&p.every(x=>Number.isFinite(x)&&x>1);
const same=(a,b)=>Date.parse(a)===Date.parse(b);
const finiteScore=x=>Number.isInteger(x)&&x>=0;

function validateQuote(q,f,at){
 if(!q||q.book!=="William Hill"||!validOdds(q.odds)||q.home!==f.home_team||q.away!==f.away_team||
    !same(q.kickoff_time,f.kickoff_time)||!(Date.parse(q.observedAt)<=Date.parse(at)&&Date.parse(q.observedAt)>=Date.parse(at)-86400000))return null;
 if(!/^https:\/\/www\.oddsderby\.co\.uk\/odds\/match\/[a-z0-9-]+\/?$/.test(q.source)&&q.source!=="https://www.football-data.co.uk/fixtures.csv"&&!verifiedDriverSource(q.source,q.home,q.away,q.kickoff_time))return null;
 return {book:q.book,source:q.source,observedAt:q.observedAt,odds:q.odds};
}

function capture(f,round,start,form,quotes,at){
 const s=f.snapshot;
 const e={id:f.fixture_id,round,home:f.home_team,away:f.away_team,kickoff:f.kickoff_time,
  recorded:at,calculated:s?.candidate_calculated_at??null,research_model_version:s?.candidate_model_version??null,reason:null,quote:null,market:null,forecasts:{}};
 if(!(s?.home_n8>=4&&s.away_n8>=4))return {...e,reason:"Fewer than four venue matches"};
 if(s.candidate_model_version!=="v3_24_venue8_50_noppg_l60"||!(Date.parse(e.calculated)<=Date.parse(at)))
  return {...e,reason:"No valid pre-match snapshot"};
 const candidates=quotes.filter(q=>q.home===e.home&&q.away===e.away);
 const q=candidates.length===1?validateQuote(candidates[0],f,at):null;
 if(!q)return {...e,reason:"No verified William Hill prices at capture"};
 const research=[s.candidate_home_prob,s.candidate_draw_prob,s.candidate_away_prob];
 if(research.some(x=>x==null))return {...e,reason:"Missing research probability"};
 const m=normalized(q.odds.map(x=>1/x));
 e.market=m;e.quote=q;
 e.forecasts.research=decide(research.map(Number),q.odds);
 e.forecasts.draw=decide(normalized([m[0],1.1*m[1],m[2]]),q.odds);
 if(form){
  const p=predictForm(form,e.home,e.away,start);
  e.forecasts.blend=decide(m.map((x,i)=>.8*x+.2*[p.h,p.d,p.a][i]),q.odds);
 }else e.reason="Form update unavailable";
 return e;
}

function updateForm(form,prepared,gaps){
 const rows=prepared.completed.filter(m=>date(m.kickoff_time)>form.through);
 if(!rows.length)return form;
 const stats=prepared.imports.player_match_stats;
 function xg(m,team){
  const values=stats.filter(x=>x.match_id===m.match_id&&x.team_name===team&&x.xg!=null).map(x=>Number(x.xg));
  if(!values.length||!values.every(v=>Number.isFinite(v)&&v>=0))throw Error("Missing team xG for "+team);
  return values.reduce((a,b)=>a+b,0);
 }
 try{
  return advanceForm(form,rows.map(m=>{
   assert.equal(m.finished,true);
   return {home:m.home_team,away:m.away_team,date:date(m.kickoff_time),hg:m.home_score,ag:m.away_score,
    hxg:xg(m,m.home_team),axg:xg(m,m.away_team)};
  }));
 }catch(err){gaps.push("80/20 model paused. "+err.message);return null}
}

export function refreshTrial(previous,state,prepared,archive,at=new Date().toISOString()){
 assert.equal(previous.season,"2026/27");assert.equal(previous.version,1);assert.equal(archive.season,previous.season);
 assert.equal(archive.gameweek,prepared.next_gameweek);
 const trial=structuredClone(previous);
 const gaps=[];
 const {entries,results}=trial;
 for(const e of entries){
  if(results.some(r=>r.id===e.id))continue;
  const m=prepared.completed.find(x=>x.home_team===e.home&&x.away_team===e.away);
  if(!m)continue;
  if(!same(m.kickoff_time,e.kickoff)||m.finished!==true||!(Date.parse(e.kickoff)<Date.parse(at))||
     !finiteScore(m.home_score)||!finiteScore(m.away_score)){
   gaps.push("Review fixture timing or score before settlement: "+e.home+" v "+e.away);continue;
  }
  const odds=prepared.imports.historical_market_odds.find(x=>x.match_id===m.match_id);
  const close=odds&&[odds.close_home_avg,odds.close_draw_avg,odds.close_away_avg];
  results.push({id:e.id,hg:m.home_score,ag:m.away_score,recorded:at,close:validOdds(close)?close:null,source:odds?.source_url??null});
 }
 // Never resume from stale team ratings after a missed batch.
 const form=state.paused?null:updateForm(state,prepared,gaps);
 const start=archive.fixtures.map(f=>date(f.kickoff_time)).sort()[0];
 for(const f of archive.fixtures){
  if(entries.some(e=>e.id===f.fixture_id||e.home===f.home_team&&e.away===f.away_team))continue;
  if(!(Date.parse(f.kickoff_time)>Date.parse(at)))continue;
  const e=capture(f,archive.gameweek,start,form,prepared.forward_prices??[],at);
  if(e.reason)gaps.push(e.home+" v "+e.away+" — "+e.reason);
  entries.push(e);
 }
 assert.deepEqual(entries.slice(0,previous.entries.length),previous.entries);
 assert.deepEqual(results.slice(0,previous.results.length),previous.results);
 assert.equal(new Set(entries.map(e=>e.id)).size,entries.length);
 assert.equal(new Set(results.map(e=>e.id)).size,results.length);
 return {trial,state:form??{...state,paused:true},gaps,metrics:Object.fromEntries(keys.map(k=>[k,summary(trial,k)]))};
}
