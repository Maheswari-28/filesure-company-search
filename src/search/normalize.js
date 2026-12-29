export const MAX_QUERY_LENGTH = 150;
export const basicName = (value = '') => String(value ?? '').trim().toLowerCase().replace(/\s+/g, ' ');

// Keep legal form in the full name; remove it only in the derived core.
export function normalizeName(value) {
  return basicName(value).normalize('NFKC')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim().replace(/\s+/g, ' ')
    .replace(/\bpvt\b/g, 'private').replace(/\bltd\b/g, 'limited');
}
export function nameParts(value) {
  const full = normalizeName(value);
  const suffix = full.match(/(?:^| )(private limited|limited|llp|private)$/)?.[1] ?? '';
  const core = suffix ? full.slice(0, -suffix.length).trim() : full;
  return { raw: basicName(value), full, core, suffix, tokens: core.split(' ').filter(Boolean) };
}
export const normalizeCIN = (value = '') => String(value).replace(/\s/g, '').toUpperCase();
export const compareText = (a, b) => a < b ? -1 : a > b ? 1 : 0;
