import prices from "../../../data/weekend-2027-01-02-comparison.json";
import {decide} from "../../../lib/strategy-trial";
import styles from "./strategy-tracker.module.css";

type Fixture = {fixture_id:number; kickoff_time:string; home_team:string; away_team:string};
const uk = new Intl.DateTimeFormat("en-GB", {
  timeZone:"Europe/London", day:"numeric", month:"short", hour:"2-digit", minute:"2-digit"
});
const sides = ["Home", "Draw", "Away"];

// Display-only observations. Never supply these lines to trial or settlement code.
export function upcomingPrices(active:Fixture[] | undefined, now:number | null) {
  if (now === null || !active) return [];
  return prices.entries.filter(e => {
    const kick = Date.parse(e.kickoff);
    return Date.parse(e.observedAt) <= now && now < kick && e.offers.length >= 2 &&
      active.some(f => f.fixture_id === e.id && f.home_team === e.home &&
        f.away_team === e.away && Date.parse(f.kickoff_time) === kick);
  });
}

export function OddsComparison({entries}:{entries:ReturnType<typeof upcomingPrices>}) {
  const books = new Set(entries.flatMap(e => e.offers.map(o => o.book)));
  const stamps = entries.map(e=>Date.parse(e.observedAt));
  const from = uk.format(Math.min(...stamps)), to = uk.format(Math.max(...stamps));
  const percent=(n:number)=>(n*100).toFixed(1)+"%";
  const titles=["Research","80/20 form","Draw adjusted"];
  const index=entries.map(e=>{
   const odds=sides.map((_,i)=>Math.max(...e.offers.map(o=>o.odds[i])));
   const picks=e.probabilities.slice(0,3).map(p=>decide(p,odds));
   const favourite=e.probabilities[0].indexOf(Math.max(...e.probabilities[0]));
   return {e,odds,picks,favourite};
  });
  const away=index.filter(x=>x.picks[0].take&&x.picks[0].side===2).length;
  const n=index.filter(x=>x.picks[0].take).length;
  const average=(j:number)=>percent(entries.reduce((s,e)=>s+e.probabilities[j][2],0)/entries.length);
  return <div id="gw19-prices">
    <div className={styles.compare}>
      <strong>GW{prices.round} · {entries.length} upcoming {entries.length===1?"match":"matches"} · {books.size} bookmakers</strong>
      <span>CompareTheOdds · listed {from}{from===to?"":" to "+to} UK</span>
    </div>
    <p>Highest decimal odds for each result. Open a fixture to compare every bookmaker. These are public listings, not live quotes.</p>
    <div className={styles.note}><strong>Research · {index.filter(x=>x.favourite===2).length} away favourites, {away} away picks from {n} qualifiers</strong><span>Mean away chance {average(0)} · William Hill {average(3)} without margin</span></div>
    <p>Weekend Review uses 24 team matches, eight at the venue and a 60-match league baseline. The favourite has the highest probability. The pick maximises expected return at the best listed prices, with a 5% minimum. Long odds can magnify a small probability error.</p>
    <p><a href="/betting/formbook?view=weekend">Compare both team windows in Formbook</a> · Listed William Hill prices supply the market reference. These provisional comparisons leave the original unpriced trial and paper ledger unchanged.</p>
    <div className="tablewrap"><table aria-label="Upcoming model comparison"><thead><tr><th>Fixture</th><th>Research favourite</th>{titles.map(n=><th key={n}>{n} pick</th>)}</tr></thead>
    <tbody>{index.map(({e,odds,picks,favourite})=><tr key={e.id}><td>{e.home} v {e.away}</td><td>{sides[favourite]} · {percent(e.probabilities[0][favourite])}</td>{picks.map((p,k)=><td key={k}>{p.take?sides[p.side]+" @ "+odds[p.side].toFixed(2)+" (+"+percent(p.ev)+")":"Pass"}</td>)}</tr>)}</tbody></table></div>
    <p>Expand a fixture below for probabilities, team news and all listed prices. Check availability and confirmed line-ups before relying on any estimate.</p>
    <div className={styles.priceHead}><span>Kick-off · UK time</span>{sides.map(s=><span key={s}>{s}</span>)}</div>
    {entries.map(e=>{
      const top = sides.map((_,i)=>Math.max(...e.offers.map(o=>o.odds[i])));
      return <details className={styles.priceMatch} key={e.id} data-comparison={e.id}>
        <summary>
          <span className={styles.teams}><b>{e.home} v {e.away}</b><small>{uk.format(Date.parse(e.kickoff))} UK</small></span>
          {top.map((v,i)=>{
            const ties = e.offers.filter(o=>o.odds[i]===v);
            return <span key={sides[i]} className={styles.priceCell}>
              <span>{sides[i]}</span><b>{v.toFixed(2)}</b>
              <small>{ties[0].book}{ties.length>1?" +"+(ties.length-1):""}</small>
            </span>;
          })}
        </summary>
        <div className={styles.body}>
          <p><b>Team news · {uk.format(Date.parse(e.newsAt))} UK</b> · {e.news} <a href={e.newsUrl} target="_blank" rel="noreferrer">Source</a></p>
          <div className="tablewrap"><table><thead><tr><th>Chance</th>{sides.map(n=><th key={n}>{n}</th>)}</tr></thead><tbody>{e.probabilities.map((p,j)=><tr key={j}><td>{titles[j]||"William Hill fair"}</td>{p.map((v,i)=><td key={i}>{percent(v)}</td>)}</tr>)}</tbody></table></div>
          <div className="tablewrap"><table className={styles.matrix} aria-label={e.home+" v "+e.away+" decimal odds"}>
            <thead><tr><th scope="col">Bookmaker</th>{sides.map(s=><th key={s} scope="col">{s}</th>)}</tr></thead>
            <tbody>{e.offers.map(o=><tr key={o.book}><th scope="row">{o.book}</th>
              {o.odds.map((v,i)=><td key={sides[i]}>{v===top[i]?<strong className={styles.flag}>{v.toFixed(2)}</strong>:v.toFixed(2)}</td>)}
            </tr>)}</tbody>
          </table></div>
          <p><a href={e.source} target="_blank" rel="noreferrer">CompareTheOdds</a> · Listed <time dateTime={e.observedAt}>{uk.format(Date.parse(e.observedAt))} UK</time>. Bold prices include ties.</p>
        </div>
      </details>;
    })}
  </div>;
}

