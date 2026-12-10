/** Market data fetchers. All functions fail soft: callers use defaults on error. */
import { DEFAULT_RATES } from './products.js';

const BCB = (serie) => `https://api.bcb.gov.br/dados/serie/bcdata.sgs.${serie}/dados/ultimos/1?formato=json`;

async function fetchJson(url, timeoutMs = 6000) {
  const res = await fetch(url, { signal: AbortSignal.timeout(timeoutMs) });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

const lastValue = async (serie) => Number((await fetchJson(BCB(serie)))[0].valor) / 100;

/** Selic target (432), CDI annualized (4389) and IPCA over 12 months (13522). */
export async function fetchRates() {
  const [selic, cdi, ipca] = await Promise.allSettled([lastValue(432), lastValue(4389), lastValue(13522)]);
  const pick = (r, fallback) => (r.status === 'fulfilled' && Number.isFinite(r.value) ? r.value : fallback);
  const rates = {
    selic: pick(selic, DEFAULT_RATES.selic),
    cdi: pick(cdi, DEFAULT_RATES.cdi),
    ipca: pick(ipca, DEFAULT_RATES.ipca),
  };
  const live = [selic, cdi, ipca].every((r) => r.status === 'fulfilled');
  return { rates, live };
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
