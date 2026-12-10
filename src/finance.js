/** Pure financial calculations. No DOM, no network. */

export const IR_BRACKETS = [
  { maxDays: 180, rate: 0.225 },
  { maxDays: 360, rate: 0.2 },
  { maxDays: 720, rate: 0.175 },
  { maxDays: Infinity, rate: 0.15 },
];

/** Regressive income tax rate for a holding period in days. */
export function irRate(days) {
  return IR_BRACKETS.find((b) => days <= b.maxDays).rate;
}

/** Converts an annual effective rate to its monthly equivalent. */
export const annualToMonthly = (annual) => (1 + annual) ** (1 / 12) - 1;

function taxOnLots(lots, month, tax) {
  if (tax === 'none') return 0;
  return lots.reduce((sum, lot) => {
    const gain = Math.max(0, lot.value - lot.principal);
    const rate = tax === 'flat15' ? 0.15 : irRate((month - lot.start) * 30);
    return sum + gain * rate;
  }, 0);
}

/**
 * Month-by-month simulation. Contributions are made at the end of each month.
 * @param {object} p
 * @param {number} p.initial initial deposit
 * @param {number} p.monthly contribution amount, paid per `frequency`
 * @param {'monthly'|'annual'} [p.frequency] how often the contribution is made
 * @param {number} p.annualRate gross annual rate (0.1 = 10%)
 * @param {number} p.months horizon in months
 * @param {'regressive'|'flat15'|'none'} [p.tax]
 * @param {number} [p.inflation] annual inflation used for the real series
 */
export function simulate({ initial, monthly, annualRate, months, frequency = 'monthly', tax = 'regressive', inflation = 0 }) {
  const rate = annualToMonthly(annualRate);
  const inflationRate = annualToMonthly(inflation);
  const lots = initial > 0 ? [{ principal: initial, value: initial, start: 0 }] : [];
  let invested = initial;

  const snapshot = (month, interest = 0) => {
    const gross = lots.reduce((s, l) => s + l.value, 0);
    const taxDue = taxOnLots(lots, month, tax);
    const net = gross - taxDue;
    return { month, invested, gross, tax: taxDue, net, real: net / (1 + inflationRate) ** month, interest };
  };

  const points = [snapshot(0)];
  for (let month = 1; month <= months; month++) {
    const before = lots.reduce((sum, l) => sum + l.value, 0);
    for (const lot of lots) lot.value *= 1 + rate;
    const interest = lots.reduce((sum, l) => sum + l.value, 0) - before;
    const due = frequency === 'annual' ? month % 12 === 0 : true;
    if (monthly > 0 && due) {
      lots.push({ principal: monthly, value: monthly, start: month });
      invested += monthly;
    }
    points.push(snapshot(month, interest));
  }
  return points;
}

/** Summary of the last point of a simulation. */
export function summarize(points) {
  const last = points[points.length - 1];
  const netProfit = last.net - last.invested;
  return {
    invested: last.invested,
    gross: last.gross,
    tax: last.tax,
    net: last.net,
    real: last.real,
    grossProfit: last.gross - last.invested,
    netProfit,
    returnPct: last.invested > 0 ? netProfit / last.invested : 0,
    firstMonthInterest: points[1]?.interest ?? 0,
    lastMonthInterest: last.interest,
    avgMonthlyInterest: points.length > 1 ? (last.gross - last.invested) / (points.length - 1) : 0,
  };
}

/** Aggregates yearly contributions vs. accumulated interest (for stacked bars). */
export function yearlyBreakdown(points) {
  const rows = [];
  for (let m = 12; m < points.length + 11; m += 12) {
    const p = points[Math.min(m, points.length - 1)];
    rows.push({ year: Math.ceil(m / 12), invested: p.invested, interest: p.gross - p.invested });
  }
  return rows;
}

/**
 * Rows for the tower chart: accumulated contributions and interest per bar, plus the yield of that bar's period.
 * Windows of up to 24 months are shown month by month; longer windows are aggregated by year.
 * @param {ReturnType<typeof simulate>} points
 * @param {number} windowMonths how many months from the start to show
 */
export function towerSeries(points, windowMonths) {
  const last = points.length - 1;
  const end = Math.max(1, Math.min(windowMonths, last));
  const monthly = end <= 24;
  const step = monthly ? 1 : 12;
  const rows = [];
  for (let to = step; to < end + step; to += step) {
    const m = Math.min(to, end);
    const from = m - (monthly ? 1 : ((m - 1) % 12) + 1);
    const p = points[m];
    let yieldInPeriod = 0;
    for (let i = from + 1; i <= m; i++) yieldInPeriod += points[i].interest;
    rows.push({
      label: monthly ? `Mês ${m}` : `Ano ${Math.ceil(m / 12)}`,
      granularity: monthly ? 'monthly' : 'yearly',
      invested: p.invested,
      interest: p.gross - p.invested,
      yield: yieldInPeriod,
    });
    if (m === end) break;
  }
  return rows;
}
