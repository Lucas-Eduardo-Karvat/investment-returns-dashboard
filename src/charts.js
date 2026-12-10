/** Chart.js setup. Charts are created once and mutated in place so updates animate smoothly. */
import { formatBRL, formatCompact } from './format.js';

const PALETTE = ['#5eead4', '#818cf8', '#f9a8d4', '#fcd34d', '#93c5fd', '#fdba74'];
const css = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
const ANIMATION = { duration: 700, easing: 'easeOutQuart' };

/** Draws the value above each bar (or the stack total for stacked charts). */
const valueLabels = {
  id: 'valueLabels',
  afterDatasetsDraw(chart, _args, opts) {
    if (!opts?.enabled?.(chart)) return;
    const { ctx } = chart;
    const metas = chart.data.datasets.map((_, i) => chart.getDatasetMeta(i)).filter((m) => !m.hidden);
    const top = metas[metas.length - 1];
    ctx.save();
    ctx.font = `600 11px Inter, system-ui, sans-serif`;
    ctx.fillStyle = css('--text');
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    top.data.forEach((bar, i) => {
      const total = chart.data.datasets.reduce((s, d) => s + (Number(d.data[i]) || 0), 0);
      if (!total) return;
      const y = Math.min(...metas.map((m) => m.data[i].y));
      ctx.fillText(opts.format(total), bar.x, y - 6);
    });
    ctx.restore();
  },
};

function baseOptions() {
  const muted = css('--muted');
  return {
    responsive: true,
    maintainAspectRatio: false,
    animation: ANIMATION,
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

  const towersOpts = baseOptions();
  towersOpts.interaction = { mode: 'nearest', intersect: true };
  towersOpts.plugins.legend.display = false;
  towersOpts.plugins.valueLabels = { enabled: () => true, format: formatCompact };
  towersOpts.plugins.tooltip.callbacks.title = (items) => items[0].label;
  towersOpts.plugins.tooltip.callbacks.label = (c) => ` Valor final líquido: ${formatBRL(c.parsed.y)}`;
  const towers = new Chart(get('chart-towers'), {
    type: 'bar',
    data: { labels: [], datasets: [{ label: 'Valor final líquido', data: [], backgroundColor: [], borderRadius: 8, maxBarThickness: 72 }] },
    options: towersOpts,
    plugins: [valueLabels],
  });

  const yearlyOpts = baseOptions();
  yearlyOpts.scales.x.stacked = true;
  yearlyOpts.scales.y.stacked = true;
  yearlyOpts.plugins.valueLabels = { enabled: (c) => c.data.labels.length <= 12, format: formatCompact };
  const yearly = new Chart(get('chart-yearly'), {
    type: 'bar',
    data: {
      labels: [],
      datasets: [
        { label: 'Aportes', data: [], backgroundColor: accent2, borderRadius: 4, stack: 's' },
        { label: 'Juros', data: [], backgroundColor: accent, borderRadius: 4, stack: 's' },
      ],
    },
    options: yearlyOpts,
    plugins: [valueLabels],
  });

  const donut = new Chart(get('chart-donut'), {
    type: 'doughnut',
    data: { labels: ['Investido', 'Lucro líquido', 'Imposto'], datasets: [{ data: [0, 0, 0], backgroundColor: [accent2, accent, '#f87171'], borderWidth: 0, hoverOffset: 6 }] },
    options: {
      responsive: true, maintainAspectRatio: false, cutout: '72%', animation: ANIMATION,
      plugins: {
        legend: { position: 'bottom', labels: { color: css('--muted'), usePointStyle: true, boxWidth: 6 } },
        tooltip: { callbacks: { label: (c) => ` ${c.label}: ${formatBRL(c.parsed)}` } },
      },
    },
  });

  const monthly = new Chart(get('chart-monthly'), {
    type: 'bar',
    data: { labels: [], datasets: [{ label: 'Rendimento bruto no mês', data: [], backgroundColor: accent, borderRadius: 3, maxBarThickness: 18 }] },
    options: (() => {
      const o = baseOptions();
      o.plugins.legend.display = false;
      o.scales.y.ticks.callback = (v) => formatCompact(v);
      return o;
    })(),
  });

  const real = new Chart(get('chart-real'), {
    type: 'line',
    data: { labels: [], datasets: [line('Nominal', accent), line('Real (descontada a inflação)', '#fcd34d', { borderDash: [4, 4] })] },
    options: baseOptions(),
  });

  const compare = new Chart(get('chart-compare'), { type: 'line', data: { labels: [], datasets: [] }, options: baseOptions() });

  return { growth, towers, monthly, yearly, donut, real, compare, growthCtx };
}

/** Re-applies theme colors after a light/dark switch. */
export function applyTheme(charts) {
  const muted = css('--muted');
  const grid = css('--grid');
  const tooltip = { backgroundColor: css('--surface-2'), titleColor: css('--text'), bodyColor: css('--text'), borderColor: css('--border') };
  for (const c of [charts.growth, charts.towers, charts.monthly, charts.yearly, charts.real, charts.compare]) {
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
  charts.yearly.data.datasets[0].backgroundColor = accent2;
  charts.yearly.data.datasets[1].backgroundColor = accent;
  charts.donut.data.datasets[0].backgroundColor = [accent2, accent, '#f87171'];
  charts.real.data.datasets[0].borderColor = accent;
  charts.monthly.data.datasets[0].backgroundColor = accent;
}

export function updateCharts(charts, { points, yearly, summary, products }) {
  const accent = css('--accent');
  const muted = `${css('--accent-2')}99`;
  const timeline = points.map((p) => (p.month % 12 === 0 ? `Ano ${p.month / 12}` : `Mês ${p.month}`));

  charts.growth.data.labels = timeline;
  charts.growth.data.datasets[0].data = points.map((p) => p.net);
  charts.growth.data.datasets[1].data = points.map((p) => p.invested);

  charts.towers.data.labels = products.map((p) => p.name);
  charts.towers.data.datasets[0].data = products.map((p) => p.points[p.points.length - 1].net);
  charts.towers.data.datasets[0].backgroundColor = products.map((p) => (p.active ? accent : muted));

  charts.yearly.data.labels = yearly.map((r) => `Ano ${r.year}`);
  charts.yearly.data.datasets[0].data = yearly.map((r) => r.invested);
  charts.yearly.data.datasets[1].data = yearly.map((r) => r.interest);

  charts.monthly.data.labels = points.slice(1).map((p) => `Mês ${p.month}`);
  charts.monthly.data.datasets[0].data = points.slice(1).map((p) => p.interest);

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
