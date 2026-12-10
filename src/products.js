/** Investment products and how their gross annual rate derives from market rates. */

export const DEFAULT_RATES = { selic: 0.1365, cdi: 0.1355, ipca: 0.0463 };

/**
 * @param {{selic:number, cdi:number, ipca:number}} rates annual market rates
 * @param {{cdbPct?:number, lciPct?:number, ipcaSpread?:number, equity?:number}} [opts]
 */
export function buildProducts(rates, opts = {}) {
  const { cdbPct = 1, lciPct = 0.9, ipcaSpread = 0.06, equity = 0.12 } = opts;
  const poupanca = rates.selic > 0.085 ? 1.005 ** 12 - 1 : rates.selic * 0.7;
  return [
    { id: 'poupanca', name: 'Poupança', annualRate: poupanca, tax: 'none' },
    { id: 'cdb', name: `CDB ${Math.round(cdbPct * 100)}% CDI`, annualRate: rates.cdi * cdbPct, tax: 'regressive' },
    { id: 'lci', name: `LCI/LCA ${Math.round(lciPct * 100)}% CDI`, annualRate: rates.cdi * lciPct, tax: 'none' },
    { id: 'selic', name: 'Tesouro Selic', annualRate: rates.selic - 0.002, tax: 'regressive' },
    { id: 'ipca', name: `Tesouro IPCA+ ${(ipcaSpread * 100).toFixed(1)}%`, annualRate: (1 + rates.ipca) * (1 + ipcaSpread) - 1, tax: 'regressive' },
    { id: 'equity', name: 'Ações / FIIs', annualRate: equity, tax: 'flat15' },
  ];
}
