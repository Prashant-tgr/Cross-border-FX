// Converts an amount to USD using the stored rate feeds. Currencies with no rate count as 0.
export const usdConverter = (feeds) => {
  const mids = new Map(feeds.map((f) => [f.corridor, f.midMarketRate]));
  return (amount, currency) => {
    if (currency === 'USD') return amount || 0;
    const rate = mids.get(`${currency}-USD`) || (mids.get(`USD-${currency}`) ? 1 / mids.get(`USD-${currency}`) : 0);
    return (amount || 0) * rate;
  };
};
