import {useMemo,useState} from 'react';
import {loadCompanies,filterOptions} from './data/loadCompanies.js';
import {createSearchEngine} from './search/searchEngine.js';
import {applyFilters,hasFilters} from './search/filters.js';
import SearchBar from './components/SearchBar.jsx';
import Filters from './components/Filters.jsx';
import EmptyState from './components/EmptyState.jsx';
import SearchResults from './components/SearchResults.jsx';

const initialFilters={state:'',status:''};
let data;
try { const companies=loadCompanies(); data={companies,options:filterOptions(companies),engine:createSearchEngine(companies)}; }
catch(error) { data={error:error.message}; }

function Directory({data}) {
  const {companies,options,engine}=data;
  const [query,setQuery]=useState('');
  const [filters,setFilters]=useState(initialFilters);
  const searched=useMemo(()=>engine.search(query),[engine,query]);
  const matches=useMemo(()=>applyFilters(searched.matches,filters),[searched,filters]);
  const suggestions=useMemo(()=>applyFilters(searched.suggestions,filters),[searched,filters]);
  const filtered=hasFilters(filters);
  const welcome=!query.trim()&&!filtered;
  const resetFilters=()=>setFilters(initialFilters);
  const stats={companies:companies.length,states:options.states.length,statuses:options.statuses.length};
  const noResults=!matches.length&&!suggestions.length;
  const excluded=noResults&&filtered&&(searched.matches.length>0||searched.suggestions.length>0);
  const emptyKind=welcome?'welcome':excluded?'filtered':searched.mode==='invalid'||searched.mode==='short'?searched.mode:'none';
  const message=excluded?(searched.mode==='cin-exact'?'An exact CIN match exists, but the selected filters exclude it. Clear filters to see the company.':undefined):searched.message||(searched.mode==='cin-suggestions'?'No exact CIN match or sufficiently close candidate exists in this dataset. Verify the identifier or try a company name.':undefined);
  return <><header className="site-header"><div className="header-inner"><a className="brand" href="./" aria-label="FileSure company directory home"><span className="brand-mark" aria-hidden="true">F<span>.</span></span><span>FileSure <small> / Company directory</small></span></a><span className="dataset-tag">Assessment dataset</span></div></header><main className="container"><section className="hero"><p className="eyebrow">COMPANY INTELLIGENCE</p><h1>Company search</h1><p>Discover companies, compare registered details and identify the right entity with confidence.</p></section><section className="search-panel" aria-label="Search and filters"><SearchBar query={query} onChange={setQuery}/><Filters filters={filters} options={options} onChange={setFilters} onReset={resetFilters}/></section><div className="results-region" aria-live="polite" aria-atomic="false">{welcome||noResults?<EmptyState kind={emptyKind} query={query} message={message} stats={stats} onExample={setQuery} onClearFilters={resetFilters} onClearSearch={()=>setQuery('')}/>:<SearchResults key={JSON.stringify([query,filters.state,filters.status])} matches={matches} suggestions={suggestions} mode={searched.mode} query={query}/>}</div></main><footer className="site-footer"><span>FileSure · Technical assessment</span><span>Fictional company records. Not an official registry or legal verification service.</span></footer></>;
}
export default function App(){return data.error?<main className="container"><h1>Unable to load company data</h1><p role="alert">{data.error}</p><p>Check the bundled CSV and reload the application.</p></main>:<Directory data={data}/>;}
