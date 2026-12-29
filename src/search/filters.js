export const hasFilters = ({state = '', status = ''} = {}) => Boolean(state || status);
export function applyFilters(results, { state = '', status = '' } = {}) {
  return results.filter(({company}) => (!state || company.state === state) && (!status || company.status === status));
}
