import { annualToMonthly, simulate, summarize, towerSeries } from './finance.js';
import { buildProducts, DEFAULT_RATES } from './products.js';
import { fetchRates, fetchTickerReturn } from './api.js';
import { createCharts, updateCharts, applyTheme } from './charts.js';
import { animateNumber, bindCurrencyInput, formatBRL, formatPct, parseCurrency, parseDecimal } from './format.js';

const $ = (id) => document.getElementById(id);

const state = { rates: { ...DEFAULT_RATES }, productId: 'cdb', equity: 0.12, frequency: 'monthly', towerWindow: 12 };
const WINDOWS = [[6, '6 meses'], [12, '1 ano'], [24, '2 anos'], [60, '5 anos'], [120, '10 anos']];
let charts;
let scheduled = false;
let replayNext = true; // the first render and every filter change replay the tower animation

const decimalInput = (id, fallback = 0) => {
  const v = parseDecimal($(id).value);
  return Number.isFinite(v) && v >= 0 ? v : fallback;
};
const toInput = (value, digits = 2) => value.toFixed(digits).replace('.', ',');

const products = () => buildProducts(state.rates, { equity: state.equity });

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
  $('rate').value = toInput(p.annualRate * 100);
  const taxLabel = { none: 'isento de IR', regressive: 'IR regressivo', flat15: 'IR de 15% sobre o ganho' }[p.tax];
  $('rate-hint').textContent = `Sugestão para ${p.name} (${taxLabel}). Você pode editar.`;
}

function setFrequency(frequency) {
  state.frequency = frequency;
  $('freq-monthly').setAttribute('aria-pressed', String(frequency === 'monthly'));
  $('freq-annual').setAttribute('aria-pressed', String(frequency === 'annual'));
  schedule();
}

/** Builds the period filter for the tower chart and returns the effective window in months. */
function renderTowerFilter(months) {
  const box = $('tower-filter');
  const options = [...WINDOWS.filter(([m]) => m < months), [months, 'Tudo']];
  const selected = options.find(([m]) => m === state.towerWindow) ?? options[options.length - 1];
  box.innerHTML = '';
  for (const [m, label] of options) {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = label;
    b.setAttribute('aria-pressed', String(m === selected[0]));
    b.addEventListener('click', () => {
      state.towerWindow = m;
      replayNext = true;
      render();
    });
    box.append(b);
  }
  return selected[0];
}

function render() {
  const initial = parseCurrency($('initial').value);
  const monthly = parseCurrency($('monthly').value);
  const years = Math.max(1, Math.min(50, Math.round(Number($('years').value) || 1)));
  const inflation = decimalInput('inflation') / 100;
  const months = years * 12;

  const list = products();
  const selected = list.find((p) => p.id === state.productId);
  const annualRate = decimalInput('rate', selected.annualRate * 100) / 100;

  const common = { initial, monthly, months, inflation, frequency: state.frequency };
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
  const monthlyRate = annualToMonthly(annualRate);
  animateNumber($('kpi-monthly-rate'), monthlyRate, (v) => formatPct(v, 2));
  animateNumber($('kpi-first-yield'), summary.firstMonthInterest, formatBRL);
  animateNumber($('kpi-last-yield'), summary.lastMonthInterest, formatBRL);
  $('kpi-avg-yield').textContent = `média de ${formatBRL(summary.avgMonthlyInterest)} por mês`;
  $('rate-monthly').textContent = `≈ ${formatPct(monthlyRate, 3)} ao mês`;
  $('kpi-profit').className = summary.netProfit >= 0 ? 'pos' : 'neg';
  $('kpi-caption').textContent = `${selected.name} · ${years} ${years === 1 ? 'ano' : 'anos'} · aporte ${state.frequency === 'monthly' ? 'mensal' : 'anual'}`;

  const towerRows = towerSeries(points, renderTowerFilter(months));
  const replay = replayNext;
  replayNext = false;
  updateCharts(charts, { points, towerRows, summary, products: compare, replay });
}

async function loadRates() {
  const status = $('rates-status');
  const { rates, loaded } = await fetchRates();
  state.rates = rates;
  const label = { selic: 'Selic', cdi: 'CDI', ipca: 'IPCA' };
  status.textContent = loaded.length
    ? [...Object.keys(label)].filter((k) => loaded.includes(k)).map((k) => `${label[k]} ${formatPct(rates[k], 2)}`).join(' · ')
      + (loaded.length < 3 ? ' (parcial)' : '')
    : 'taxas padrão (offline)';
  status.classList.toggle('live', loaded.length === 3);
  if (loaded.includes('ipca')) $('inflation').value = toInput(rates.ipca * 100, 1);
  renderChips();
  syncRateInput();
  schedule();
}

async function lookupTicker() {
  const hint = $('ticker-hint');
  hint.textContent = 'Buscando…';
  try {
    const { annualReturn, price, symbol } = await fetchTickerReturn($('ticker').value);
    state.equity = Math.max(0, annualReturn);
    $('rate').value = toInput(state.equity * 100);
    hint.textContent = `${symbol}: R$ ${toInput(price)} · retorno anualizado de ${formatPct(annualReturn)} em 2 anos (passado não garante futuro).`;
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
    render();
  });
}

function init() {
  initTheme();
  charts = createCharts();
  applyTheme(charts);

  bindCurrencyInput($('initial'), schedule);
  bindCurrencyInput($('monthly'), schedule);
  $('years').addEventListener('input', () => { $('years-range').value = $('years').value; schedule(); });
  $('years-range').addEventListener('input', () => { $('years').value = $('years-range').value; schedule(); });
  $('rate').addEventListener('input', schedule);
  $('inflation').addEventListener('input', schedule);
  $('freq-monthly').addEventListener('click', () => setFrequency('monthly'));
  $('freq-annual').addEventListener('click', () => setFrequency('annual'));
  $('ticker-btn').addEventListener('click', lookupTicker);
  $('ticker').addEventListener('keydown', (e) => { if (e.key === 'Enter') lookupTicker(); });

  renderChips();
  syncRateInput();
  render();
  loadRates();
}

// Chart.js is loaded with `defer`; wait until the document is parsed.
if (window.Chart) init(); else window.addEventListener('load', init);
