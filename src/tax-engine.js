/**
 * Phase 1 demo estimator for Latvian economic-activity taxpayers.
 *
 * This is intentionally isolated from UI code because tax calculations must
 * later be replaced by a versioned, expert-validated rules engine.
 *
 * The simplified model uses:
 * - taxable profit = income - deductible expenses;
 * - configurable social contribution reserve;
 * - configurable personal income tax reserve;
 * - a fixed safety buffer;
 * - optional minimum annual tax notice.
 *
 * It is not a tax return calculator and does not account for all allowances,
 * thresholds, contribution bases, other employment income, VAT, dependants,
 * pensions, losses, special regimes, or individual circumstances.
 */

export const DEFAULT_TAX_PROFILE = {
  country: "LV",
  regime: "general",
  incomeTaxRate: 25.5,
  socialRate: 31.07,
  socialContributionShare: 100,
  safetyBufferRate: 5,
  annualNonTaxableMinimum: 6600,
  monthlySocialThreshold: 780,
  minimumAnnualTax: 50,
};

const roundMoney = value => Math.round((Number(value) + Number.EPSILON) * 100) / 100;

export function calculateTaxEstimate(transactions, profile = DEFAULT_TAX_PROFILE) {
  const income = transactions
    .filter(item => item.type === "income")
    .reduce((sum, item) => sum + Number(item.amount || 0), 0);

  const expenses = transactions
    .filter(item => item.type === "expense")
    .reduce((sum, item) => sum + Number(item.amount || 0), 0);

  const deductibleExpenses = transactions
    .filter(item => item.type === "expense" && item.deductible)
    .reduce((sum, item) => sum + Number(item.amount || 0), 0);

  const profit = Math.max(0, income - deductibleExpenses);
  const taxableAfterMinimum = Math.max(0, profit - Number(profile.annualNonTaxableMinimum || 0));

  // The demo applies a configurable share of profit as the social contribution base.
  const socialBase = profit * (Number(profile.socialContributionShare || 0) / 100);
  const socialReserve = socialBase * (Number(profile.socialRate || 0) / 100);

  // Paid social contributions may generally affect taxable income; this demo
  // subtracts its estimated social reserve before estimating IIN.
  const incomeTaxBase = Math.max(0, taxableAfterMinimum - socialReserve);
  const incomeTaxReserve = incomeTaxBase * (Number(profile.incomeTaxRate || 0) / 100);

  const safetyBuffer = profit * (Number(profile.safetyBufferRate || 0) / 100);
  const totalReserve = Math.min(profit, socialReserve + incomeTaxReserve + safetyBuffer);
  const spendable = Math.max(0, income - expenses - totalReserve);

  return {
    income: roundMoney(income),
    expenses: roundMoney(expenses),
    deductibleExpenses: roundMoney(deductibleExpenses),
    profit: roundMoney(profit),
    socialReserve: roundMoney(socialReserve),
    incomeTaxReserve: roundMoney(incomeTaxReserve),
    safetyBuffer: roundMoney(safetyBuffer),
    totalReserve: roundMoney(totalReserve),
    spendable: roundMoney(spendable),
  };
}

export function calculateQuarterlyEstimate(transactions, profile) {
  const grouped = [1, 2, 3, 4].map(quarter => {
    const items = transactions.filter(item => {
      const month = new Date(item.date + "T00:00:00").getMonth() + 1;
      return Math.ceil(month / 3) === quarter;
    });
    return { quarter, ...calculateTaxEstimate(items, { ...profile, annualNonTaxableMinimum: 0 }) };
  });
  return grouped;
}
