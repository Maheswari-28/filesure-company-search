export default function Filters({filters,options,onChange,onReset}) {
  return <div className="filters">
    <div><label htmlFor="state-filter">Registered state</label><select id="state-filter" value={filters.state} onChange={e=>onChange({...filters,state:e.target.value})}><option value="">All states</option>{options.states.map(s=><option key={s}>{s}</option>)}</select></div>
    <div><label htmlFor="status-filter">Company status</label><select id="status-filter" value={filters.status} onChange={e=>onChange({...filters,status:e.target.value})}><option value="">All statuses</option>{options.statuses.map(s=><option key={s}>{s}</option>)}</select></div>
    {(filters.state||filters.status)&&<button type="button" className="text-button reset-filters" onClick={onReset}>Clear filters</button>}
  </div>;
}
