import Fuse from 'fuse.js';
import { basicName, nameParts, normalizeCIN, compareText, MAX_QUERY_LENGTH } from './normalize.js';
import { isCINLike, searchCIN } from './cinSearch.js';

const options = { keys: ['core'], includeScore: true, threshold: .30, ignoreLocation: true, ignoreFieldNorm: true, minMatchCharLength: 3 };
const identityOrder = (a,b) => compareText(basicName(a.company.name), basicName(b.company.name)) || compareText(a.company.company_number,b.company.company_number);
const result = (mode, matches = [], suggestions = [], message = '') => ({ mode, matches, suggestions, message });

function rank(a,b) {
  return a.tier - b.tier || b.suffixAgreement - a.suffixAgreement || b.coverage - a.coverage ||
    a.quality - b.quality || Number(a.source === 'former') - Number(b.source === 'former') || identityOrder(a,b);
}

// A short token must match a word prefix; longer tokens can match within a word.
function tokenMatch(query, token) { return token.startsWith(query) || (query.length >= 4 && token.includes(query)); }
function deterministic(entry, q, weights) {
  const { parts, source } = entry;
  const former = source === 'former';
  const suffixAgreement = q.suffix ? Number(q.suffix === parts.suffix) : 0;
  const covered = q.tokens.filter(t => parts.tokens.some(p => tokenMatch(t,p)));
  const coverage = covered.reduce((sum,t) => sum + (weights.get(t) ?? 1), 0);
  const all = q.tokens.length > 0 && covered.length === q.tokens.length;
  let tier, quality, kind;
  if (parts.raw === q.raw) { tier = former ? 2 : 1; quality = 0; kind = 'Exact'; }
  else if (parts.full === q.full) { tier = former ? 4 : 3; quality = 0; kind = 'Normalized'; }
  else if (all) {
    tier = former ? 6 : 5;
    quality = parts.core === q.core ? 0 : parts.core.includes(q.core) ? 1 : 2;
    kind = parts.core === q.core ? 'Core' : 'Partial';
  } else return null;
  return { company: entry.company, source, tier, suffixAgreement, coverage, quality, kind: `${kind} ${former ? 'former' : 'registered'} name match`, matchedName: entry.name };
}

export function createSearchEngine(companies) {
  const cinMap = new Map(companies.map(c => [c.company_number,c]));
  const current = companies.map(company => ({company, source:'current', name:company.name, parts:company.current, core:company.current.core}));
  const former = companies.filter(c => c.former).map(company => ({company, source:'former', name:company.old_name, parts:company.former, core:company.former.core}));
  const entries = [...current,...former];
  const indexes = [new Fuse(current,options),new Fuse(former,options)];
  const frequency = new Map();
  for (const entry of entries) for (const token of new Set(entry.parts.tokens)) frequency.set(token,(frequency.get(token) ?? 0)+1);
  const weights = new Map([...frequency].map(([token,count]) => [token,Math.log(1 + entries.length/count)]));
  // In this corpus industry terms occur >=43 times; distinctive prefixes peak at 37.
  const generic = token => (frequency.get(token) ?? 0) >= 40 || token === 'india';
  const browse = companies.map(company => ({ company, kind: '', source: 'browse' })).sort(identityOrder);

  function search(input) {
    const raw = String(input ?? '').trim();
    if (!raw) return result('browse',browse);
    if (raw.length > MAX_QUERY_LENGTH) return result('invalid',[],[],'Enter a name or CIN of 150 characters or fewer.');
    if (cinMap.has(normalizeCIN(raw)) || isCINLike(raw)) return searchCIN(raw,companies,cinMap);
    const q = nameParts(raw);
    if (!q.full || !q.core) return result('invalid',[],[],'Enter a company name or CIN, not just punctuation or a legal suffix.');
    if (q.core.length < 2) return result('short',[],[],'Enter at least two characters to search.');
    const found = new Map();
    function add(match) {
      const key = match.company.company_number;
      const prior = found.get(key);
      if (!prior) found.set(key, { ...match, reasons: [match] });
      else {
        const reasons = [...prior.reasons,match];
        found.set(key,{ ...(rank(match,prior)<0 ? match : prior), reasons });
      }
    }
    for (const entry of entries) {
      const match = deterministic(entry,q,weights);
      if (match) add(match);
    }
    // Avoid fuzzy matching short or generic-only queries. Each distinctive query
    // token must independently match the same alias via Fuse or deterministic prefix.
    const distinctive = q.tokens.filter(t => !generic(t));
    if (q.core.length >= 4 && distinctive.length && distinctive.every(t => t.length >= 3)) {
      for (const index of indexes) {
        const full = new Map(index.search(q.core).map(r => [r.item,r.score ?? 1]));
        const tokenMaps = q.tokens.map(t => t.length < 3 ? new Map() : new Map(index.search(t).map(r => [r.item,r.score ?? 1])));
        // Token-level retrieval also supports reordered words and partial typo queries.
        const candidates = new Set([...full.keys(),...tokenMaps.flatMap(m => [...m.keys()])]);
        for (const entry of candidates) {
          const scores = q.tokens.map((t,i) => entry.parts.tokens.some(p => tokenMatch(t,p)) ? 0 : tokenMaps[i].get(entry));
          if (scores.some(s => s === undefined)) continue;
          const weighted = q.tokens.map(t => weights.get(t) ?? Math.log(1+entries.length));
          const sum = weighted.reduce((a,b)=>a+b,0);
          const quality = scores.reduce((a,s,i)=>a+s*weighted[i],0)/sum;
          if (quality > .30) continue;
          const existing = found.get(entry.company.company_number);
          if (existing?.reasons.some(r => r.source === entry.source)) continue;
          add({ company:entry.company, source:entry.source, tier:7, suffixAgreement:q.suffix ? Number(q.suffix===entry.parts.suffix) : 0,
            coverage:0, quality, kind:`Similar ${entry.source==='former'?'former':'registered'} name`, matchedName:entry.name });
        }
      }
    }
    return result('name', [...found.values()].sort(rank));
  }
  return { search };
}
