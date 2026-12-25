// Real mid-market reference rates, published daily by open.er-api.com and cached for an hour.
const cache = new Map();

export const fetchMidRate = async (from, to) => {
  let hit = cache.get(from);
  if (!hit || Date.now() - hit.at > 3600000) {
    try {
      const res = await fetch(`https://open.er-api.com/v6/latest/${from}`, { signal: AbortSignal.timeout(4000) });
      const json = await res.json();
      if (json.result === 'success') {
        hit = { at: Date.now(), rates: json.rates };
        cache.set(from, hit);
      }
    } catch {
      // Keep the last good rates; the caller falls back to the stored rate if there are none.
    }
  }
  return hit?.rates?.[to] || null;
};
