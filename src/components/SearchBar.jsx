import { MAX_QUERY_LENGTH } from '../search/normalize.js';
export default function SearchBar({query,onChange}) {
  return <div className="search-field">
    <label htmlFor="company-query">Company name or CIN</label>
    <div className="search-input">
      <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 4.5 4.5"/></svg>
      <input id="company-query" type="search" value={query} onChange={e=>onChange(e.target.value)} placeholder="e.g. Kaveriya Trading or U63241UP2023PTC100000" autoComplete="off" spellCheck={false} aria-describedby="search-hint" />
      {query && <button type="button" className="clear-input" onClick={()=>onChange('')} aria-label="Clear search">×</button>}
    </div>
    <small id="search-hint" className={query.trim().length>MAX_QUERY_LENGTH?'warning-text':''}>{query.trim().length>MAX_QUERY_LENGTH?'Query exceeds the 150-character limit.':'Search by registered name, former name or Company Identification Number.'}</small>
  </div>;
}
