export const roundMoney = (amount: number): number => Math.round((amount + Number.EPSILON) * 100) / 100;

export const sumMoney = (amounts: number[]): number =>
  roundMoney(amounts.reduce((total, amount) => total + amount, 0));

export const percentageOf = (part: number, whole: number): number =>
  whole > 0 ? Math.round((part / whole) * 1000) / 10 : 0;

/** Splits an amount by percentages. The last share takes the rounding difference. */
export const splitByPercentages = (total: number, percentages: number[]): number[] => {
  const shares = percentages.map((percentage) => roundMoney((total * percentage) / 100));
  const allButLast = sumMoney(shares.slice(0, -1));
  return [...shares.slice(0, -1), roundMoney(total - allButLast)];
};

export const formatRupees = (amount: number): string =>
  `Rs. ${amount.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
