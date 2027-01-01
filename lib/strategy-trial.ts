// Independent prospective simulations. They never create approved paper bets.
export const names = {research:"Research", blend:"80/20 form", draw:"Draw adjusted"} as const;
export type Strategy = keyof typeof names;
export const keys = Object.keys(names) as Strategy[];
export type Quote = {book:string;source:string;observedAt:string;odds:number[]};
export type Forecast = {p:number[];side:number;ev:number;take:boolean};
export type Entry = {
 id:number;round:number;home:string;away:string;kickoff:string;recorded:string;
 calculated:string|null;research_model_version?:string|null;reason:string|null;quote:Quote|null;market:number[]|null;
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

// Keep the reference book and outcome probabilities fixed. Each comparison
// is a separate prospective record. Never use three maxima to infer a market.
export type Offer = {book:string;odds:number[]};
export type Panel = Quote & {offers:(Offer & {source:string;observedAt:string})[];
  home:string;away:string;kickoff_time:string};
export type BestQuote = Quote & {offers:Offer[];books:string[]};
export type BestEntry = Entry & {quote:BestQuote|null};
export type BestBook = Pick<Trial,"season"|"version"> & {entries:BestEntry[]};
const sources=["William Hill","888sport","Betway","Coral","Grosvenor Sport","Ladbrokes","LiveScore Bet","Paddy Power","Sky Bet","Unibet","Virgin Bet","Betfair"];

// A last-resort public comparison provider; only an exact fixture URL is
// permitted. Prices must still pass all existing same-source/market gates.
export function verifiedDriverSource(source:string,home:string,away:string,kickoff:string){
 if(!Number.isFinite(Date.parse(kickoff)))return false;
 const aliases:Record<string,string>={"AFC Bournemouth":"Bournemouth","Brighton & Hove Albion":"Brighton and Hove Albion"};
 const slug=(team:string)=>(aliases[team]??team).toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");
 const parts=new Intl.DateTimeFormat("en-GB",{timeZone:"Europe/London",year:"numeric",month:"numeric",day:"numeric"}).formatToParts(new Date(kickoff));
 const get=(type:string)=>parts.find(p=>p.type===type)?.value;
 const month=["jan","feb","mar","apr","may","jun","jul","aug","sep","oct","nov","dec"][Number(get("month"))-1];
 // Keep historical single-digit links valid alongside the current DD format.
 const day=String(Number(get("day")));
 return [day.padStart(2,"0"),day].some(d=>
  source===`https://oddsdriver.co.uk/odds/${slug(home)}-v-${slug(away)}-odds-${d}-${month}-${get("year")}`);
}

function pricePanel(e:Entry,q:Panel,at:string):BestQuote|null{
 const observed=Date.parse(q.observedAt),recorded=Date.parse(at);
 if(q.book!=="William Hill"||q.home!==e.home||q.away!==e.away||
    Date.parse(q.kickoff_time)!==Date.parse(e.kickoff)||
    !(observed<=recorded&&observed>=recorded-86400000)||
    (!( /^https:\/\/www\.oddsderby\.co\.uk\/odds\/match\/[a-z0-9-]+\/?$/.test(q.source)&&q.source.endsWith(e.kickoff.slice(0,10))) &&
     !verifiedDriverSource(q.source,e.home,e.away,e.kickoff))||!Array.isArray(q.offers))return null;
 const offers:Offer[]=[];
 for(const book of sources){
  const matches=q.offers.filter(r=>r?.book===book);
  if(matches.length!==1)continue;
  const line=matches[0];
  if(line.source!==q.source||line.observedAt!==q.observedAt||!Array.isArray(line.odds)
   ||line.odds.length!==3||!line.odds.every(o=>Number.isFinite(o)&&o>1&&o<=500))continue;
  const total=line.odds.reduce((sum,o)=>sum+1/o,0);
  if(total<1||total>1.25)continue;
  offers.push({book,odds:[...line.odds]});
 }
 if(offers.length<2||offers[0].book!==q.book||!Array.isArray(q.odds)||
   offers[0].odds.some((o,i)=>o!==q.odds[i]))return null;
 // Deterministic ties favour the benchmark, then fixed provider order. Betfair is last.
 const best=[0,1,2].map(i=>offers.reduce((a,b)=>b.odds[i]>a.odds[i]?b:a));
 return {book:"Best prices",source:q.source,observedAt:q.observedAt,offers,
  odds:best.map((x,i)=>x.odds[i]),books:best.map(x=>x.book)};
}

export function appendPrices(previous:BestBook,newEntries:Entry[],panels:Panel[],at:string):BestBook{
 if(previous.season!=="2026/27"||previous.version!==1)throw Error("Unsupported comparison season");
 const entries=previous.entries.slice();
 for(const e of newEntries){
  if(entries.some(old=>old.id===e.id||(old.home===e.home&&old.away===e.away)))continue;
  if(!(Date.parse(e.recorded)<=Date.parse(at)&&Date.parse(at)<Date.parse(e.kickoff)))continue;
  const matching=panels.filter(q=>q.home===e.home&&q.away===e.away);
  const quote=e.quote&&e.market&&matching.length===1?pricePanel(e,matching[0],at):null;
  const forecasts:Entry["forecasts"]={};
  if(quote)for(const k of keys){
   const f=e.forecasts[k];
   if(f)forecasts[k]=decide(f.p,quote.odds);
  }
  entries.push({...e,recorded:at,quote,forecasts,reason:quote?e.reason:
    e.quote?"Fewer than two verified bookmaker prices":e.reason||"No benchmark"});
 }
 return {...previous,entries};
}
