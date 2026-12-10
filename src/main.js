import { simulate, summarize, yearlyBreakdown } from './finance.js';
import { buildProducts, DEFAULT_RATES } from './products.js';
import { fetchRates, fetchTickerReturn } from './api.js';
import { createCharts, updateCharts, applyTheme } from './charts.js';
import { animateNumber, formatBRL, formatPct } from './format.js';

const $ = (id) => document.getElementById(id);

const state = { rates: { ...DEFAULT_RATES }, productId: 'cdb', customRate: null, equity: 0.12 };
let charts;
let scheduled = false;

/** Pairs a number input with its range slider so both stay in sync. */
function bindPair(id, onChange) {
  const num = $(id);
  const range = $(`${id}-range`);
  num.addEventListener('input', () => { range.value = num.value; onChange(); });
  range.addEventListener('input', () => { num.value = range.value; onChange(); });
}

const readNumber = (id, fallback = 0) => {
  const v = parseFloat($(id).value);
  return Number.isFinite(v) && v >= 0 ? v : fallback;
};

function products() {
  return buildProducts(state.rates, { equity: state.equity });
}

function schedule() {
  if (scheduled) return;
  scheduled = true;
  requestAnimationFrame(() => { scheduled = false; render(); });
}

function renderChips() {
  const box = $('product-chips');
  box.innerHTML = '';
  for (const p of products()) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'chip';
    b.setAttribute('role', 'radio');
    b.textContent = p.name;
    b.setAttribute('aria-checked', String(p.id === state.productId));
    b.addEventListener('click', () => {
      state.productId = p.id;
      state.customRate = null;
      syncRateInput();
      renderChips();
      schedule();
    });
    box.append(b);
  }
  $('ticker-field').hidden = state.productId !== 'equity';
}

function syncRateInput() {
  const p = products().find((x) => x.id === state.productId);
  $('rate').value = (p.annualRate * 100).toFixed(2);
  const taxLabel = { none: 'isento de IR', regressive: 'IR regressivo', flat15: 'IR de 15% sobre o ganho' }[p.tax];
  $('rate-hint').textContent = `Taxa sugerida para ${p.name} (${taxLabel}). Você pode editar.`;
}

function render() {
  const initial = readNumber('initial');
  const monthly = readNumber('monthly');
  const years = Math.max(1, Math.min(50, Math.round(readNumber('years', 1))));
  const inflation = readNumber('inflation') / 100;
  const months = years * 12;

  const list = products();
  const selected = list.find((p) => p.id === state.productId);
  const annualRate = readNumber('rate', selected.annualRate * 100) / 100;

  const common = { initial, monthly, months, inflation };
  const points = simulate({ ...common, annualRate, tax: selected.tax });
  const summary = summarize(points);

  const compare = list.map((p) => ({
    name: p.name,
    active: p.id === selected.id,
    points: simulate({ ...common, annualRate: p.id === selected.id ? annualRate : p.annualRate, tax: p.tax }),
  }));

  animateNumber($('kpi-net'), summary.net, formatBRL);
  animateNumber($('kpi-invested'), summary.invested, formatBRL);
  animateNumber($('kpi-profit'), summary.netProfit, formatBRL);
  animateNumber($('kpi-return'), summary.returnPct, (v) => formatPct(v));
  animateNumber($('kpi-real'), summary.real, formatBRL);
  $('kpi-profit').className = summary.netProfit >= 0 ? 'pos' : 'neg';

  updateCharts(charts, { points, yearly: yearlyBreakdown(points), summary, products: compare });
}

async function loadRates() {
  const status = $('rates-status');
  const { rates, live } = await fetchRates();
  state.rates = rates;
  status.textContent = live
    ? `Selic ${formatPct(rates.selic, 2)} · CDI ${formatPct(rates.cdi, 2)} · IPCA ${formatPct(rates.ipca, 2)}`
    : 'taxas padrão (offline)';
  status.classList.toggle('live', live);
  if (live) $('inflation').value = (rates.ipca * 100).toFixed(1);
  renderChips();
  if (state.customRate === null) syncRateInput();
  schedule();
}

async function lookupTicker() {
  const hint = $('ticker-hint');
  hint.textContent = 'Buscando…';
  try {
    const { annualReturn, price, symbol } = await fetchTickerReturn($('ticker').value);
    state.equity = Math.max(0, annualReturn);
    syncRateInput();
    $('rate').value = (state.equity * 100).toFixed(2);
    hint.textContent = `${symbol}: R$ ${price.toFixed(2)} · retorno anualizado de ${formatPct(annualReturn)} em 2 anos (passado não garante futuro).`;
    schedule();
  } catch {
    hint.textContent = 'Não foi possível buscar este ticker. Informe a taxa manualmente.';
  }
}

function initTheme() {
  const saved = localStorage.getItem('theme');
  if (saved) document.documentElement.dataset.theme = saved;
  $('theme-toggle').addEventListener('click', () => {
    const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    localStorage.setItem('theme', next);
    applyTheme(charts);
  });
}

function init() {
  initTheme();
  charts = createCharts();
  applyTheme(charts);
  for (const id of ['initial', 'monthly', 'years']) bindPair(id, schedule);
  $('rate').addEventListener('input', () => { state.customRate = readNumber('rate'); schedule(); });
  $('inflation').addEventListener('input', schedule);
  $('ticker-btn').addEventListener('click', lookupTicker);
  $('ticker').addEventListener('keydown', (e) => { if (e.key === 'Enter') lookupTicker(); });
  renderChips();
  syncRateInput();
  render();
  loadRates();
}

// Chart.js is loaded with `defer`; wait until the document is parsed.
if (window.Chart) init(); else window.addEventListener('load', init);
