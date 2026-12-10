/** Chart.js setup. Charts are created once and mutated in place so updates animate smoothly. */
import { formatBRL, formatCompact } from './format.js';

const PALETTE = ['#5eead4', '#818cf8', '#f9a8d4', '#fcd34d', '#93c5fd', '#fdba74'];
const css = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
const QUICK = { duration: 450, easing: 'easeOutQuart' };
/** Bars rise one after the other. */
const RISE = {
  duration: 900,
  easing: 'easeOutCubic',
  delay: (ctx) => (ctx.type === 'data' && ctx.mode === 'default' ? ctx.dataIndex * 45 : 0),
};
const short = (v) => formatCompact(v).replace('R$ ', '');

/** Draws the value above each bar (or the stack total), fading in as the bar rises. */
const valueLabels = {
  id: 'valueLabels',
  afterDatasetsDraw(chart, _args, opts) {
    if (!opts?.enabled) return;
    const { ctx, scales: { y } } = chart;
    const count = chart.data.labels.length;
    const metas = chart.data.datasets.map((_, i) => chart.getDatasetMeta(i)).filter((m) => !m.hidden);
    ctx.save();
    ctx.font = `600 ${count > 12 ? 10 : 11}px Inter, system-ui, sans-serif`;
    ctx.fillStyle = css('--text');
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    metas[metas.length - 1].data.forEach((bar, i) => {
      const total = chart.data.datasets.reduce((s, d) => s + (Number(d.data[i]) || 0), 0);
      if (!total) return;
      const top = Math.min(...metas.map((m) => m.data[i].y));
      const finalTop = y.getPixelForValue(total);
      const progress = Math.max(0, Math.min(1, (y.getPixelForValue(0) - top) / (y.getPixelForValue(0) - finalTop || 1)));
      ctx.globalAlpha = progress ** 3;
      ctx.fillText(opts.format(total, chart), bar.x, top - 6);
    });
    ctx.restore();
  },
};

function baseOptions() {
  const muted = css('--muted');
  return {
    responsive: true,
    maintainAspectRatio: false,
    animation: { duration: 700, easing: 'easeOutQuart' },
    interaction: { mode: 'index', intersect: false },
    layout: { padding: { top: 18 } },
    plugins: {
      legend: { align: 'end', labels: { color: muted, usePointStyle: true, boxWidth: 6, font: { family: 'Inter' } } },
      tooltip: {
        backgroundColor: css('--surface-2'), titleColor: css('--text'), bodyColor: css('--text'),
        borderColor: css('--border'), borderWidth: 1, padding: 12, boxPadding: 4,
        callbacks: { label: (c) => ` ${c.dataset.label}: ${formatBRL(c.parsed.y ?? c.parsed)}` },
      },
    },
    scales: {
      x: { grid: { display: false }, ticks: { color: muted, maxTicksLimit: 10 }, border: { display: false } },
      y: { grid: { color: css('--grid') }, ticks: { color: muted, callback: formatCompact }, border: { display: false } },
    },
  };
}

function gradient(ctx, color) {
  const grad = ctx.createLinearGradient(0, 0, 0, ctx.canvas.height);
  grad.addColorStop(0, `${color}55`);
  grad.addColorStop(1, `${color}00`);
  return grad;
}

const line = (label, color, extra = {}) => ({
  label, borderColor: color, borderWidth: 2, pointRadius: 0, pointHoverRadius: 4, tension: 0.35, data: [], ...extra,
});

export function createCharts() {
  const get = (id) => document.getElementById(id).getContext('2d');
  const accent = css('--accent');
  const accent2 = css('--accent-2');

  const growthCtx = get('chart-growth');
  const growth = new Chart(growthCtx, {
    type: 'line',
    data: {
      labels: [],
      datasets: [
        line('Patrimônio líquido', accent, { fill: true, backgroundColor: gradient(growthCtx, accent) }),
        line('Total investido', accent2, { borderDash: [6, 6] }),
      ],
    },
    options: baseOptions(),
  });

  // Towers: accumulated contributions + interest per period, with the period yield printed under each bar.
  const towersOpts = baseOptions();
  towersOpts.layout.padding.top = 26;
  towersOpts.scales.x.stacked = true;
  towersOpts.scales.y.stacked = true;
  towersOpts.scales.x.ticks = { color: css('--muted'), autoSkip: false, maxRotation: 0, minRotation: 0, font: { size: 11, lineHeight: 1.5 }, padding: 8 };
  towersOpts.plugins.valueLabels = { enabled: true, format: (v, chart) => (chart.data.labels.length > 12 ? short(v) : formatCompact(v)) };
  towersOpts.plugins.tooltip.callbacks.title = (items) => items[0].chart.$rows?.[items[0].dataIndex]?.label ?? '';
  towersOpts.plugins.tooltip.callbacks.afterBody = (items) => {
    const row = items[0].chart.$rows?.[items[0].dataIndex];
    if (!row) return '';
    return `\nRendimento ${row.granularity === 'monthly' ? 'no mês' : 'no ano'}: ${formatBRL(row.yield)}`;
  };
  const towers = new Chart(get('chart-towers'), {
    type: 'bar',
    data: {
      labels: [],
      datasets: [
        { label: 'Aportes acumulados', data: [], backgroundColor: accent2, borderRadius: 4, borderSkipped: false, stack: 's' },
        { label: 'Juros acumulados', data: [], backgroundColor: accent, borderRadius: 4, borderSkipped: false, stack: 's' },
      ],
    },
    options: towersOpts,
    plugins: [valueLabels],
  });

  const finalOpts = baseOptions();
  finalOpts.interaction = { mode: 'nearest', intersect: true };
  finalOpts.plugins.legend.display = false;
  finalOpts.plugins.valueLabels = { enabled: true, format: (v) => short(v) };
  finalOpts.plugins.tooltip.callbacks.title = (items) => items[0].label;
  finalOpts.plugins.tooltip.callbacks.label = (c) => ` Valor final líquido: ${formatBRL(c.parsed.y)}`;
  finalOpts.scales.x.ticks.maxTicksLimit = 6;
  const final = new Chart(get('chart-final'), {
    type: 'bar',
    data: { labels: [], datasets: [{ label: 'Valor final líquido', data: [], backgroundColor: [], borderRadius: 6, maxBarThickness: 44 }] },
    options: finalOpts,
    plugins: [valueLabels],
  });

  const donut = new Chart(get('chart-donut'), {
    type: 'doughnut',
    data: { labels: ['Investido', 'Lucro líquido', 'Imposto'], datasets: [{ data: [0, 0, 0], backgroundColor: [accent2, accent, '#f87171'], borderWidth: 0, hoverOffset: 6 }] },
    options: {
      responsive: true, maintainAspectRatio: false, cutout: '72%', animation: { duration: 700, easing: 'easeOutQuart' },
      plugins: {
        legend: { position: 'bottom', labels: { color: css('--muted'), usePointStyle: true, boxWidth: 6 } },
        tooltip: { callbacks: { label: (c) => ` ${c.label}: ${formatBRL(c.parsed)}` } },
      },
    },
  });

  const real = new Chart(get('chart-real'), {
    type: 'line',
    data: { labels: [], datasets: [line('Nominal', accent), line('Real (descontada a inflação)', '#fcd34d', { borderDash: [4, 4] })] },
    options: baseOptions(),
  });

  const compare = new Chart(get('chart-compare'), { type: 'line', data: { labels: [], datasets: [] }, options: baseOptions() });

  return { growth, towers, compare, final, donut, real, growthCtx };
}

/** Re-applies theme colors after a light/dark switch. */
export function applyTheme(charts) {
  const muted = css('--muted');
  const grid = css('--grid');
  const tooltip = { backgroundColor: css('--surface-2'), titleColor: css('--text'), bodyColor: css('--text'), borderColor: css('--border') };
  for (const c of [charts.growth, charts.towers, charts.final, charts.real, charts.compare]) {
    c.options.plugins.legend.labels.color = muted;
    Object.assign(c.options.plugins.tooltip, tooltip);
    c.options.scales.x.ticks.color = muted;
    c.options.scales.y.ticks.color = muted;
    c.options.scales.y.grid.color = grid;
  }
  charts.donut.options.plugins.legend.labels.color = muted;
  const accent = css('--accent');
  const accent2 = css('--accent-2');
  const g = charts.growth.data.datasets;
  g[0].borderColor = accent; g[0].backgroundColor = gradient(charts.growthCtx, accent); g[1].borderColor = accent2;
  charts.towers.data.datasets[0].backgroundColor = accent2;
  charts.towers.data.datasets[1].backgroundColor = accent;
  charts.donut.data.datasets[0].backgroundColor = [accent2, accent, '#f87171'];
  charts.real.data.datasets[0].borderColor = accent;
}

/** Label for one tower: period name plus the yield printed below it. */
function towerLabel(row, count) {
  const value = count > 12 ? `+${short(row.yield)}` : `+${formatBRL(row.yield)}`;
  return [row.label, value];
}

/**
 * @param {object} data
 * @param {boolean} [data.replay] when true, the towers reset and rise again with a staggered animation
 */
export function updateCharts(charts, { points, towerRows, summary, products, replay = false }) {
  const accent = css('--accent');
  const muted = `${css('--accent-2')}99`;
  const timeline = points.map((p) => (p.month % 12 === 0 ? `Ano ${p.month / 12}` : `Mês ${p.month}`));

  charts.growth.data.labels = timeline;
  charts.growth.data.datasets[0].data = points.map((p) => p.net);
  charts.growth.data.datasets[1].data = points.map((p) => p.invested);

  const t = charts.towers;
  t.$rows = towerRows;
  t.data.labels = towerRows.map((r) => towerLabel(r, towerRows.length));
  if (replay) {
    t.data.datasets.forEach((d) => { d.data = towerRows.map(() => 0); });
    t.update('none');
  }
  t.options.animation = replay ? RISE : QUICK;
  t.data.datasets[0].data = towerRows.map((r) => r.invested);
  t.data.datasets[1].data = towerRows.map((r) => r.interest);

  charts.final.data.labels = products.map((p) => p.name);
  charts.final.data.datasets[0].data = products.map((p) => p.points[p.points.length - 1].net);
  charts.final.data.datasets[0].backgroundColor = products.map((p) => (p.active ? accent : muted));

  charts.donut.data.datasets[0].data = [summary.invested, Math.max(0, summary.netProfit), summary.tax];

  charts.real.data.labels = timeline;
  charts.real.data.datasets[0].data = points.map((p) => p.net);
  charts.real.data.datasets[1].data = points.map((p) => p.real);

  charts.compare.data.labels = timeline;
  charts.compare.data.datasets = products.map((p, i) => {
    const ds = charts.compare.data.datasets[i] ?? line('', PALETTE[i % PALETTE.length]);
    ds.label = p.name;
    ds.data = p.points.map((pt) => pt.net);
    ds.borderWidth = p.active ? 3 : 1.5;
    ds.borderColor = PALETTE[i % PALETTE.length];
    return ds;
  });

  Object.values(charts).forEach((c) => c.update?.());
}
