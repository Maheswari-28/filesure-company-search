import { normalizeCIN, compareText } from './normalize.js';

// Exact lookup always happens first, even before classification.
export function isCINLike(value) {
  const q = normalizeCIN(value);
  if (!/^[A-Z0-9]+$/.test(q)) return false;
  const digits = (q.match(/\d/g) ?? []).length;
  return /^[A-Z]\d{4,}/.test(q) || (q.length >= 8 && digits >= Math.max(5, q.length * .45));
}

// Only one insertion, deletion, substitution or adjacent transposition.
export function oneEditAway(a, b) {
  if (a === b || Math.abs(a.length - b.length) > 1) return false;
  if (a.length === b.length) {
    const diffs = [];
    for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) diffs.push(i);
    return diffs.length === 1 || (diffs.length === 2 && diffs[1] === diffs[0] + 1 && a[diffs[0]] === b[diffs[1]] && a[diffs[1]] === b[diffs[0]]);
  }
  const [shorter, longer] = a.length < b.length ? [a, b] : [b, a];
  let i = 0;
  while (i < shorter.length && shorter[i] === longer[i]) i++;
  return shorter.slice(i) === longer.slice(i + 1);
}
export function searchCIN(query, companies, cinMap) {
  const q = normalizeCIN(query);
  const exact = cinMap.get(q);
  if (exact) return { mode: 'cin-exact', matches: [{ company: exact, kind: 'Exact CIN match', source: 'cin', tier: 0 }], suggestions: [] };
  const suggestions = [];
  for (const company of companies) {
    const cin = company.company_number;
    const partial = q.length >= 8 && q.length < cin.length && cin.startsWith(q);
    const typo = q.length >= 20 && q.length <= 22 && oneEditAway(q, cin);
    if (partial || typo) suggestions.push({ company, kind: partial ? 'Partial CIN match' : 'Possible CIN correction', source: 'cin', tier: partial ? 1 : 2 });
  }
  suggestions.sort((a,b) => a.tier - b.tier || compareText(a.company.company_number,b.company.company_number));
  // Do not truncate before filters; the presentation layer limits visible suggestions.
  return { mode: 'cin-suggestions', matches: [], suggestions };
}
