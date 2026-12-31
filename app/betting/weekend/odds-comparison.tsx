import prices from "../../../data/weekend-2026-12-31-comparison.json";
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
  return <div id="gw19-prices">
    <div className={styles.compare}>
      <strong>GW{prices.round} · {entries.length} upcoming {entries.length===1?"match":"matches"} · {books.size} bookmakers</strong>
      <span>OddsDerby · retrieved {from}{from===to?"":" to "+to} UK</span>
    </div>
    <p>Highest decimal odds for each result. Open a fixture to compare every bookmaker. These are public listings, not live quotes.</p>
    <div className={styles.note}>Separate from the original trial. No verified William Hill benchmark was available, so these prices do not change the models or results.</div>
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
          <div className="tablewrap"><table className={styles.matrix} aria-label={e.home+" v "+e.away+" decimal odds"}>
            <thead><tr><th scope="col">Bookmaker</th>{sides.map(s=><th key={s} scope="col">{s}</th>)}</tr></thead>
            <tbody>{e.offers.map(o=><tr key={o.book}><th scope="row">{o.book}</th>
              {o.odds.map((v,i)=><td key={sides[i]}>{v===top[i]?<strong className={styles.flag}>{v.toFixed(2)}</strong>:v.toFixed(2)}</td>)}
            </tr>)}</tbody>
          </table></div>
          <p><a href={e.source} target="_blank" rel="noreferrer">OddsDerby match page ↗</a> · Retrieved <time dateTime={e.observedAt}>{uk.format(Date.parse(e.observedAt))} UK</time>. Bold prices include ties.</p>
        </div>
      </details>;
    })}
  </div>;
}
