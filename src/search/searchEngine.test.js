import { describe, expect, it } from 'vitest';
import { loadCompanies, filterOptions } from '../data/loadCompanies.js';
import { createSearchEngine } from './searchEngine.js';
import { applyFilters } from './filters.js';
import { nameParts } from './normalize.js';
import { oneEditAway } from './cinSearch.js';

const companies = loadCompanies();
const engine = createSearchEngine(companies);
const ids = matches => matches.map(m => m.company.company_number);
const search = q => engine.search(q);
const matches = q => search(q).matches;
const exactCIN = 'U63241UP2023PTC100000';
const kaveriyaActive = 'U80190KA2024PTC165760';
const lotusCurrent = 'U90022DL2017PTC126578';
const lotusFormer = ['U95186RJ1992PTC115207','U60065GJ2012PTC149868'];
const everline = 'U91543WB1991PTC100411';
const allExpected = (query, predicate) => {
  const actual = ids(matches(query));
  const expected = companies.filter(predicate).map(c=>c.company_number);
  expect(expected.length).toBeGreaterThan(0);
  expect(actual).toEqual(expect.arrayContaining(expected));
  expect(new Set(actual).size).toBe(actual.length);
};

describe('Dataset integrity',()=>{
  it('preserves 600 records, 600 unique CINs and 424 distinct names',()=>{
    expect(companies).toHaveLength(600);
    expect(new Set(companies.map(c=>c.company_number)).size).toBe(600);
    expect(new Set(companies.map(c=>c.name)).size).toBe(424);
    expect(companies.filter(c=>c.former)).toHaveLength(90);
    expect(filterOptions(companies).states).toHaveLength(10);
    expect(filterOptions(companies).statuses).toHaveLength(4);
  });
  it('keeps legal suffixes in the full normalized name',()=>{
    const a=nameParts('Lotusfield Chemicals (India) Limited');
    const b=nameParts('Lotusfield Chemicals India Pvt. Ltd.');
    expect(a.core).toBe(b.core);expect(a.full).not.toBe(b.full);
  });
});

describe('Current-name search',()=>{
  it('T01: all five Kaveriya exact-name records lead weaker matches',()=>{
    const r=matches('Kaveriya Trading Private Limited');
    expect(r.slice(0,5).every(m=>m.tier===1&&m.company.name==='Kaveriya Trading Private Limited')).toBe(true);
    expect(r.filter(m=>m.tier===1)).toHaveLength(5);
  });
  it('T02: partial Kaveriya name retrieves six current-name records',()=>allExpected('Kaveriya Trading',c=>c.name.startsWith('Kaveriya Trading')));
  it('T03: Kaveriya Tradng retrieves all six current-name records',()=>allExpected('Kaveriya Tradng',c=>c.name.startsWith('Kaveriya Trading')));
  it('T04: case and whitespace are equivalent',()=>expect(ids(matches('  kaveriya   trading private limited '))).toEqual(ids(matches('Kaveriya Trading Private Limited'))));
  it('T05: Pvt Ltd retrieves the five normalized exact names',()=>expect(matches('Kaveriya Trading Pvt Ltd').filter(m=>m.tier===3&&m.company.name==='Kaveriya Trading Private Limited')).toHaveLength(5));
  it('T06: reversed words retrieve six current-name candidates',()=>allExpected('Trading Kaveriya',c=>c.name.startsWith('Kaveriya Trading')));
  it('T07: Lotusfield Chemicals retrieves four current-name records',()=>allExpected('Lotusfield Chemicals',c=>c.name.startsWith('Lotusfield Chemicals')));
  it('T08: parentheses and Limited are preserved in priority',()=>expect(matches('Lotusfield Chemicals India Limited')[0].company.company_number).toBe('U79601GJ1996PLC163431'));
  it('T09: Chandika Agro retrieves both companies',()=>allExpected('Chandika Agro',c=>c.name.startsWith('Chandika Agro')));
  it('T10: Chandka Textiles retrieves the intended CIN',()=>expect(ids(matches('Chandka Textiles').slice(0,5))).toContain(exactCIN));
  it('exhaustively retrieves every exact current-name group',()=>{
    for(const name of new Set(companies.map(c=>c.name))) allExpected(name,c=>c.name===name);
  });
});

describe('Former-name search',()=>{
  it('T11: exact former name links to current legal entity',()=>expect(matches('Everline Foods Pvt Ltd').find(m=>m.company.company_number===everline)).toMatchObject({source:'former',matchedName:'Everline Foods Pvt Ltd',tier:2}));
  it('T12: normalized former name is discoverable',()=>expect(ids(matches('Everline Foods Private Limited'))).toContain(everline));
  it('T13: fuzzy former name is discoverable',()=>expect(ids(matches('Everline Fods').slice(0,5))).toContain(everline));
  it('T14: current Lotusfield name precedes both aliases',()=>{
    const r=matches('Lotusfield Healthcare');
    expect(ids(r.slice(0,3))).toEqual([lotusCurrent,...lotusFormer]);
    expect(r.slice(1,3).every(m=>m.source==='former')).toBe(true);
  });
  it('T15: Manthan Infra exact current and alias matches are present',()=>allExpected('Manthan Infra Private Limited',c=>c.current.full==='manthan infra private limited'||c.former?.full==='manthan infra private limited'));
  it('T16: Rangoliya Steels includes all four current and former matches',()=>allExpected('Rangoliya Steels',c=>c.current.core.startsWith('rangoliya steels')||c.former?.core.startsWith('rangoliya steels')));
  it('T17: Aarohan Foods includes both current records and both aliases',()=>allExpected('Aarohan Foods',c=>c.current.core.startsWith('aarohan foods')||c.former?.core.startsWith('aarohan foods')));
  it('exact historical spelling outranks normalized current match',()=>expect(ids(matches('Lotusfield Healthcare Pvt Ltd').slice(0,3))).toEqual([...lotusFormer,lotusCurrent]));
  it('exhaustively retrieves all 90 former-name-bearing records',()=>{
    for(const c of companies.filter(c=>c.old_name)) expect(ids(matches(c.old_name))).toContain(c.company_number);
  });
});

describe('CIN safety',()=>{
  it.each([['T18',exactCIN],['T19',exactCIN.toLowerCase()],['T20','U63241 UP2023 PTC100000']])('%s: exact lookup is exclusive',(_,q)=>{
    const r=search(q);expect(r.mode).toBe('cin-exact');expect(ids(r.matches)).toEqual([exactCIN]);expect(r.suggestions).toEqual([]);
  });
  it.each([['T21','U63241UP2023PTC100001'],['T22','U63241UP2023PTC10000'],['T23','U62341UP2023PTC100000'],['insertion','U63241UP2023PTC1000000']])('%s: unconfirmed CIN suggestions only',(_,q)=>{
    const r=search(q);expect(r.mode).toBe('cin-suggestions');expect(r.matches).toEqual([]);expect(ids(r.suggestions)).toContain(exactCIN);
  });
  it('T24: nonexistent CIN gets no misleading result',()=>{const r=search('U00000TN2020PTC999999');expect(r.matches).toEqual([]);expect(r.suggestions).toEqual([]);});
  it('all 600 CINs resolve exclusively to themselves',()=>{
    for(const c of companies){const r=search(c.company_number);expect(ids(r.matches)).toEqual([c.company_number]);expect(r.suggestions).toEqual([]);}
  });
  it('single edit comparison is conservative',()=>{
    expect(oneEditAway('ABC','ACB')).toBe(true);expect(oneEditAway('ABC','ABC')).toBe(false);expect(oneEditAway('ABC','XYZ')).toBe(false);
  });
});

describe('Filters and query boundaries',()=>{
  const k=matches('Kaveriya Trading');
  it('T25: Maharashtra yields two Kaveriya exact/core-name records',()=>expect(applyFilters(k,{state:'Maharashtra'}).filter(m=>m.company.name.startsWith('Kaveriya Trading'))).toHaveLength(2));
  it('T26: Karnataka yields two Kaveriya exact/core-name records',()=>expect(applyFilters(k,{state:'Karnataka'}).filter(m=>m.company.name.startsWith('Kaveriya Trading'))).toHaveLength(2));
  it('T27: Karnataka AND Active finds the intended company',()=>expect(ids(applyFilters(k,{state:'Karnataka',status:'Active'}))).toContain(kaveriyaActive));
  it('T28: no matching Kaveriya current names in Maharashtra AND Active',()=>expect(applyFilters(k,{state:'Maharashtra',status:'Active'}).filter(m=>m.company.name.startsWith('Kaveriya Trading'))).toHaveLength(0));
  it('T29: Active Lotusfield alias remains visible',()=>expect(ids(applyFilters(matches('Lotusfield Healthcare'),{status:'Active'}))).toContain(lotusFormer[0]));
  it('T30: empty query + Tamil Nadu browses 52 records',()=>expect(applyFilters(matches(''),{state:'Tamil Nadu'})).toHaveLength(52));
  it('T31: empty query + Amalgamated browses 91 records',()=>expect(applyFilters(matches(''),{status:'Amalgamated'})).toHaveLength(91));
  it('T32: whitespace is equivalent to empty browse',()=>expect(ids(matches('   '))).toEqual(ids(matches(''))));
  it('T33: unrelated query has no matches',()=>expect(matches('zzzxqv987')).toHaveLength(0));
  it('T34: punctuation is handled without search',()=>expect(search('@#$%').mode).toBe('invalid'));
  it('guards short, suffix-only and very long queries',()=>{
    expect(search('a').mode).toBe('short');expect(search('Pvt Ltd').mode).toBe('invalid');expect(search('x'.repeat(151)).mode).toBe('invalid');
    expect(matches('ka').every(m=>m.tier!==7)).toBe(true);
  });
  it('filtering is an order-preserving subsequence and applies AND',()=>{
    const all=matches('Kaveriya');const filters={state:'Karnataka',status:'Active'};
    expect(ids(applyFilters(all,filters))).toEqual(ids(all.filter(m=>m.company.state===filters.state&&m.company.status===filters.status)));
  });
  it('ranking is deterministic and deduplicated across aliases',()=>{
    for(const q of ['Kaveriya','Lotusfield Healthcare','Everline Fods','Manthan Infra']){
      const first=ids(matches(q));expect(ids(matches(q))).toEqual(first);expect(new Set(first).size).toBe(first.length);
    }
  });
  it('filters cannot turn an exact CIN into a suggestion',()=>{
    const r=search(exactCIN);expect(applyFilters(r.matches,{state:'Tamil Nadu'})).toEqual([]);expect(r.suggestions).toEqual([]);
  });
});
