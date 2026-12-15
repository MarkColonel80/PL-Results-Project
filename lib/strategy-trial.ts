// Independent prospective simulations. They never create approved paper bets.
export const names = {research:"Research", blend:"80/20 form", draw:"Draw adjusted"} as const;
export type Strategy = keyof typeof names;
export const keys = Object.keys(names) as Strategy[];
export type Quote = {book:string;source:string;observedAt:string;odds:number[]};
export type Forecast = {p:number[];side:number;ev:number;take:boolean};
export type Entry = {
 id:number;round:number;home:string;away:string;kickoff:string;recorded:string;
 calculated:string|null;reason:string|null;quote:Quote|null;market:number[]|null;
 forecasts:Partial<Record<Strategy,Forecast>>;
};
export type Result = {id:number;hg:number;ag:number;recorded:string;close:number[]|null;source:string|null};
export type Trial = {season:string;version:number;entries:Entry[];results:Result[]};
export function normalized(values:number[]) {
 const total=values.reduce((a,b)=>a+b,0);
 if(values.length!==3 || !values.every(x=>Number.isFinite(x)&&x>=0) || !(total>0)) throw Error("Invalid triple");
 return values.map(x=>x/total);
}
export function decide(p:number[],odds:number[]):Forecast {
 if(p.length!==3||!p.every(x=>Number.isFinite(x)&&x>=0&&x<=1)||Math.abs(p.reduce((a,b)=>a+b,0)-1)>1e-7
   ||odds.length!==3||!odds.every(x=>Number.isFinite(x)&&x>1))throw Error("Invalid 1X2 input");
 const returns=p.map((x,i)=>x*odds[i]-1);
 const ev=Math.max(...returns);
 return {p,side:returns.indexOf(ev),ev,take:ev>=.05-1e-12};
}
export function actual(r:Result){return r.hg>r.ag?0:r.hg===r.ag?1:2}
export function net(entry:Entry,k:Strategy,r:Result) {
 const f=entry.forecasts[k];
 if(entry.id!==r.id||!entry.quote||!f?.take)return 0;
 return f.side===actual(r)?entry.quote.odds[f.side]-1:-1;
}
function brier(p:number[],y:number){
 return p.reduce((sum,x,i)=>sum+(x-Number(i===y))**2,0);
}
export function summary(trial:Trial,k:Strategy) {
 const settled=new Map(trial.results.map(r=>[r.id,r]));
 let priced=0,qualified=0,bets=0,wins=0,profit=0,scored=0,loss=0,benchmark=0;
 for(const e of trial.entries){
  const f=e.forecasts[k];
  if(!e.quote||!f||!e.market)continue;
  priced++;
  if(f.take)qualified++;
  const r=settled.get(e.id);
  if(!r)continue;
  scored++;
  loss+=brier(f.p,actual(r));
  benchmark+=brier(e.market,actual(r));
  if(f.take){
   bets++; profit+=net(e,k,r);
   if(actual(r)===f.side)wins++;
  }
 }
 return {priced,qualified,bets,wins,profit,pending:qualified-bets,roi:bets?profit/bets:null,
   scored,brier:scored?loss/scored:null,market:scored?benchmark/scored:null};
}
