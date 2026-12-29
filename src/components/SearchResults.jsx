import {useState} from 'react';
import CompanyCard from './CompanyCard.jsx';
const PAGE_SIZE=24;
export default function SearchResults({matches,suggestions,mode,query}) {
  const [limit,setLimit]=useState(PAGE_SIZE);
  const isSuggestions=mode==='cin-suggestions';
  return <section aria-label="Company results">
    {isSuggestions?<div className="cin-notice" role="status"><strong>No exact CIN match found</strong><p>These are possible identifiers, not confirmed matches. Compare the full CIN and company details before relying on a result.</p><span className="entered-cin">Entered: {query}</span></div>:null}
    <div className="results-heading"><h2>{isSuggestions?`${suggestions.length} possible CIN ${suggestions.length===1?'match':'matches'}`:`${matches.length} ${matches.length===1?'company':'companies'} ${mode==='browse'?'available':'found'}`}</h2><span>{isSuggestions?'Unconfirmed candidates':mode==='browse'?'Alphabetical order':'Sorted by relevance'}</span></div>
    {isSuggestions?<><div className="results-grid">{suggestions.slice(0,5).map(m=><CompanyCard key={m.company.company_number} match={m} suggestion/>)}</div>{suggestions.length>5&&<p className="load-note">Showing 5 of {suggestions.length} possible matches. Enter more of the CIN or refine your filters.</p>}</>:<><div className="results-grid">{matches.slice(0,limit).map(m=><CompanyCard key={m.company.company_number} match={m}/>)}</div>{matches.length>limit&&<div className="load-more"><span>Showing {limit} of {matches.length} companies</span><button type="button" onClick={()=>setLimit(n=>n+PAGE_SIZE)}>Show more companies</button></div>}</>}
  </section>;
}
