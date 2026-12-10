/** Market data fetchers. All functions fail soft: callers use defaults on error. */
import { DEFAULT_RATES } from './products.js';

const BCB = (serie) => `https://api.bcb.gov.br/dados/serie/bcdata.sgs.${serie}/dados/ultimos/1?formato=json`;

async function fetchJson(url, timeoutMs = 8000) {
  // `no-store` avoids conditional requests: the BCB gateway answers 304 with an empty body for some series.
  const res = await fetch(url, { signal: AbortSignal.timeout(timeoutMs), cache: 'no-store' });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

const lastValue = async (serie) => {
  const value = Number((await fetchJson(BCB(serie)))[0]?.valor) / 100;
  if (!Number.isFinite(value)) throw new Error(`Série ${serie} inválida`);
  return value;
};

const firstOf = async (series) => {
  let error;
  for (const serie of series) {
    try { return await lastValue(serie); } catch (e) { error = e; }
  }
  throw error;
};

/**
 * Selic annualized (1178, fallback target 432), CDI annualized (4389) and IPCA over 12 months (13522).
 * `loaded` lists which rates came from the API; the rest use defaults.
 */
export async function fetchRates() {
  const entries = { selic: [1178, 432], cdi: [4389], ipca: [13522] };
  const keys = Object.keys(entries);
  const results = await Promise.allSettled(keys.map((k) => firstOf(entries[k])));
  const rates = { ...DEFAULT_RATES };
  const loaded = [];
  results.forEach((r, i) => {
    if (r.status === 'fulfilled') { rates[keys[i]] = r.value; loaded.push(keys[i]); }
  });
  return { rates, loaded, live: loaded.length === keys.length };
}

/**
 * Annualized return of a B3 ticker over the last 2 years, via brapi.dev.
 * Returns { annualReturn, price } or throws.
 */
export async function fetchTickerReturn(ticker) {
  const symbol = ticker.trim().toUpperCase();
  const data = await fetchJson(`https://brapi.dev/api/quote/${encodeURIComponent(symbol)}?range=2y&interval=1mo`);
  const result = data.results?.[0];
  const hist = result?.historicalDataPrice?.filter((h) => h.close > 0);
  if (!hist || hist.length < 2) throw new Error('Sem histórico suficiente');
  const first = hist[0];
  const last = hist[hist.length - 1];
  const years = (last.date - first.date) / (365.25 * 24 * 3600);
  const annualReturn = (last.close / first.close) ** (1 / years) - 1;
  return { annualReturn, price: result.regularMarketPrice ?? last.close, symbol };
}
