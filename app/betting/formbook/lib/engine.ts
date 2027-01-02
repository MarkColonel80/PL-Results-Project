import archived from '../data/archived.json'
import {advanceForm,predictForm,type Team,type FormState} from './form'
import start60 from '../data/start60.json'
import start24 from '../data/start24.json'
import prior from '../data/prior.json'
import history from '../data/history.json'
import next from '../data/next.json'
export type Game={id:number,gw:number,h:string,a:string,ko:string,score?:number[],xg?:number[],lines:(string|number)[][],close?:number[],url?:string,news?:string,stamp?:string,newsAt?:string,newsUrl?:string,report?:string,notes?:string,hold?:boolean,xi?:boolean,lock?:number[][],lockedAt?:string,window?:number,threshold?:number}
export const teams=Object.keys(start60.teams)
export const initial={games:next as Game[],window:60,threshold:5}
export type State=typeof initial
export const sum=(p:number[])=>p.reduce((a,b)=>a+b,0)
export const avg=(p:number[])=>sum(p)/p.length
export const norm=(p:number[])=>p.map(x=>x/sum(p))
export const top=(p:number[])=>p.indexOf(Math.max(...p))
export const sides=[0,1,2]
export const outcome=(s:number[])=>1-Math.sign(s[0]-s[1])
export const uk=(d:Date)=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/London',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit'}).format(d).replace(' ','T')
function research(h:Team,a:Team,league:number[][],w:number){
 const l=sides.slice(0,2).map(i=>avg(league.slice(-60).map(r=>.35*r[i]+.65*r[i+2])))
 const mid=avg(l)
 function profile(t:Team,venue:number){
  const all=t.rows.slice(-w),v=t.rows.filter(r=>r[0]===venue).slice(-8)
  function blend(r:number[],i:number,weight:number){return weight*r[i+2]+(1-weight)*Math.min(r[i],r[i+2]+1)}
  const strength=(i:number)=>(sum(all.map(r=>blend(r,i,.65)))+4*mid)/(all.length+4)
  const split=(i:number)=>avg(v.map(r=>blend(r,i,.5)))
  return {n:all.length,v:v.length,att:strength(1),def:strength(2),va:split(1),vd:split(2)}
 }
 const H=profile(h,1),A=profile(a,0),samples=[H.n,A.n,H.v,A.v]
 if(Math.min(H.v,A.v)<4)return {samples,p:[]}
 const lambda=(b:number,x:typeof H,y:typeof H)=>Math.max(.15,Math.min(4.5,Math.sqrt(b*Math.sqrt(x.va*y.vd))*Math.pow(Math.max(.05,x.att*y.def/mid**2),.75)))
 function poisson(x:number){const r=[Math.exp(-x)];for(let k=1;k<=24;k++)r.push(r[k-1]*x/k);return r}
 const p=[0,0,0],home=poisson(lambda(l[0],H,A)),away=poisson(lambda(l[1],A,H))
 home.forEach((x,i)=>away.forEach((y,j)=>p[1-Math.sign(i-j)]+=x*y))
 return {samples,p:norm(p)}
}
export function predict(state:State,price='Best prices'){
 let form:FormState=state.window===60?start60:start24
 const past=[...prior], games=[...history as Game[],...state.games].sort((a,b)=>a.ko.localeCompare(b.ko))
 let paused=false
 return Array.from(new Set(games.map(g=>g.gw))).flatMap(gw=>{
  const round=games.filter(g=>g.gw===gw),start=round[0].ko.slice(0,10)
  const predictions=round.map(g=>{
   const ref=g.lines.find(l=>l[0]==='William Hill')??g.lines[0]
   const group=price==='Best prices'?(gw<=18?g.lines.slice(1):g.lines):g.lines.filter(l=>l[0]===price)
   const odds=group.length?sides.map(i=>Math.max(...group.map(l=>Number(l[i+1])))):[]
   const books=odds.map((o,i)=>group.find(l=>l[i+1]===o)![0] as string)
   const market=ref?norm(ref.slice(1).map(v=>1/Number(v))):[]
   const r=research(form.teams[g.h],form.teams[g.a],past,state.window)
   const ok=!paused&&start>form.through&&r.p.length>0
   let probs:number[][]=[[],[],[],market]
   if(ok){
    const f=predictForm(form,g.h,g.a,start,state.window)
    probs=[r.p,market.map((v,i)=>.8*v+.2*[f.h,f.d,f.a][i]),norm(market.map((v,i)=>v*(i===1?1.1:1))),market]
   }
   const origin=archived[(g.h+"|"+g.a) as keyof typeof archived]
   if(state.window===24&&g.gw===19&&origin&&ok)probs[0]=origin.probs
   if(g.lock)probs=g.lock
   const result=g.score?outcome(g.score):-1
   const bets=probs.map(p=>{
    const values=odds.length?p.map((x,i)=>x*odds[i]-1):[]
    const side=top(values),ev=values[side]??NaN,take=ev>=(g.threshold??state.threshold)/100-1e-10
    return {side,ev,take,profit:result<0||!take?0:result===side?odds[side]-1:-1}
   })
   const original=archived[(g.h+"|"+g.a) as keyof typeof archived]
   return {...g,original,result,odds,books,probs,bets,samples:r.samples,ref:ref?.[0] as string,reason:paused||start<=form.through?'Waiting for earlier results and xG':!r.p.length?'Fewer than four games at this venue':!ref?'Prices needed':''}
  })
  if(round.length!==10||round.some(g=>!g.score||!g.xg)||start<=form.through)paused=true
  if(!paused){
   form=advanceForm(form,round.map(g=>({date:g.ko.slice(0,10),home:g.h,away:g.a,hg:g.score![0],ag:g.score![1],hxg:g.xg![0],axg:g.xg![1]})))
   round.forEach(g=>past.push([...g.score!,...g.xg!]))
  }
  return predictions
 })
}
export type Row=ReturnType<typeof predict>[number]
export function stats(rows:Row[],i:number){
 const rs=rows.filter(r=>r.score&&r.probs.every(p=>p.length===3)&&r.odds.length)
 const picks=rs.filter(r=>r.bets[i].take),profit=sum(picks.map(r=>r.bets[i].profit)),n=rs.length
 return {n,profit,bets:picks.length,roi:profit/picks.length,wins:picks.filter(r=>r.bets[i].profit>0).length,accuracy:avg(rs.map(r=>+(top(r.probs[i])===r.result))),brier:avg(rs.map(r=>sum(r.probs[i].map((p,k)=>(p-Number(k===r.result))**2)))),loss:avg(rs.map(r=>-Math.log(Math.max(1e-15,r.probs[i][r.result]))))}
}

