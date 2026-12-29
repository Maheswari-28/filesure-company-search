import Papa from 'papaparse';
import csv from './companies.csv?raw';
import { normalizeCIN, nameParts, compareText } from '../search/normalize.js';

const REQUIRED = ['company_number','name','old_name','state','incorporated','status','paid_up_capital_inr'];
const CIN_PATTERN = /^[LU]\d{5}[A-Z]{2}\d{4}[A-Z]{3}\d{6}$/;
export function parseCompanies(text) {
  const parsed = Papa.parse(text, { header: true, skipEmptyLines: 'greedy' });
  if (parsed.errors.length) throw new Error(`CSV parsing failed: ${parsed.errors[0].message}`);
  if (!REQUIRED.every(key => parsed.meta.fields?.includes(key))) throw new Error('Missing required CSV columns.');
  const seen = new Set();
  return parsed.data.map((row, i) => {
    const cin = normalizeCIN(row.company_number);
    const capital = Number(row.paid_up_capital_inr);
    const date = row.incorporated;
    if (!CIN_PATTERN.test(cin) || seen.has(cin) || !row.name?.trim() || !row.state?.trim() || !row.status?.trim() ||
      !row.paid_up_capital_inr?.trim() || !Number.isSafeInteger(capital) || capital < 0 ||
      !/^\d{4}-\d{2}-\d{2}$/.test(date) || !Number.isFinite(Date.parse(date)) || new Date(date).toISOString().slice(0,10) !== date) {
      throw new Error(`Invalid or duplicate company record at CSV row ${i + 2}.`);
    }
    seen.add(cin);
    return { ...row, company_number: cin, old_name: row.old_name?.trim() ? row.old_name : null,
      paid_up_capital_inr: capital, current: nameParts(row.name), former: row.old_name?.trim() ? nameParts(row.old_name) : null };
  });
}
let cached;
export function loadCompanies() {
  if (!cached) cached = parseCompanies(csv);
  return cached;
}
export function filterOptions(companies) {
  const unique = key => [...new Set(companies.map(c => c[key]))].sort(compareText);
  return { states: unique('state'), statuses: unique('status') };
}
