/** Chart.js setup. Charts are created once and mutated in place so updates animate smoothly. */
import { formatBRL, formatCompact } from './format.js';

const PALETTE = ['#5eead4', '#818cf8', '#f9a8d4', '#fcd34d', '#93c5fd', '#fdba74'];

const css = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();

function baseOptions() {
  const muted = css('--muted');
  return {
    responsive: true,
    maintainAspectRatio: false,
    animation: { duration: 700, easing: 'easeOutQuart' },
    interaction: { mode: 'index', intersect: false },
    plugins: {
      legend: { labels: { color: muted, usePointStyle: true, boxWidth: 6, font: { family: 'Inter' } } },
      tooltip: { callbacks: { label: (c) => ` ${c.dataset.label}: ${formatBRL(c.parsed.y ?? c.parsed)}` } },
    },
    scales: {
      x: { grid: { display: false }, ticks: { color: muted, maxTicksLimit: 8 }, border: { display: false } },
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

  const yearly = new Chart(get('chart-yearly'), {
    type: 'bar',
    data: {
      labels: [],
      datasets: [
        { label: 'Aportes', data: [], backgroundColor: accent2, borderRadius: 4, stack: 's' },
        { label: 'Juros', data: [], backgroundColor: accent, borderRadius: 4, stack: 's' },
      ],
    },
    options: (() => {
      const o = baseOptions();
      o.scales.x.stacked = true;
      o.scales.y.stacked = true;
      return o;
    })(),
  });

  const donut = new Chart(get('chart-donut'), {
    type: 'doughnut',
    data: { labels: ['Investido', 'Lucro líquido', 'Imposto'], datasets: [{ data: [0, 0, 0], backgroundColor: [accent2, accent, '#f87171'], borderWidth: 0, hoverOffset: 6 }] },
    options: {
      responsive: true, maintainAspectRatio: false, cutout: '72%',
      animation: { duration: 700, easing: 'easeOutQuart' },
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

  const compare = new Chart(get('chart-compare'), {
    type: 'line',
    data: { labels: [], datasets: [] },
    options: baseOptions(),
  });

  return { growth, yearly, donut, real, compare, growthCtx };
}

/** Re-applies theme colors after a light/dark switch. */
export function applyTheme(charts) {
  const muted = css('--muted');
  const grid = css('--grid');
  const accent = css('--accent');
  const accent2 = css('--accent-2');
  for (const c of [charts.growth, charts.yearly, charts.real, charts.compare]) {
    c.options.plugins.legend.labels.color = muted;
    c.options.scales.x.ticks.color = muted;
    c.options.scales.y.ticks.color = muted;
    c.options.scales.y.grid.color = grid;
  }
  charts.donut.options.plugins.legend.labels.color = muted;
  const g = charts.growth.data.datasets;
  g[0].borderColor = accent; g[0].backgroundColor = gradient(charts.growthCtx, accent); g[1].borderColor = accent2;
  charts.yearly.data.datasets[0].backgroundColor = accent2;
  charts.yearly.data.datasets[1].backgroundColor = accent;
  charts.donut.data.datasets[0].backgroundColor = [accent2, accent, '#f87171'];
  charts.real.data.datasets[0].borderColor = accent;
  Object.values(charts).forEach((c) => c.update?.('none'));
}

export function updateCharts(charts, { points, yearly, summary, products }) {
  const sparse = points.map((p) => (p.month % 12 === 0 ? `Ano ${p.month / 12}` : `Mês ${p.month}`));
  const set = (chart, lbls) => { chart.data.labels = lbls; };

  set(charts.growth, sparse);
  charts.growth.data.datasets[0].data = points.map((p) => p.net);
  charts.growth.data.datasets[1].data = points.map((p) => p.invested);

  set(charts.yearly, yearly.map((r) => `Ano ${r.year}`));
  charts.yearly.data.datasets[0].data = yearly.map((r) => r.invested);
  charts.yearly.data.datasets[1].data = yearly.map((r) => r.interest);

  charts.donut.data.datasets[0].data = [summary.invested, Math.max(0, summary.netProfit), summary.tax];

  set(charts.real, sparse);
  charts.real.data.datasets[0].data = points.map((p) => p.net);
  charts.real.data.datasets[1].data = points.map((p) => p.real);

  set(charts.compare, sparse);
  charts.compare.data.datasets = products.map((p, i) => {
    const existing = charts.compare.data.datasets[i];
    const ds = existing ?? line('', PALETTE[i % PALETTE.length]);
    ds.label = p.name;
    ds.data = p.points.map((pt) => pt.net);
    ds.borderWidth = p.active ? 3 : 1.5;
    ds.borderColor = PALETTE[i % PALETTE.length];
    return ds;
  });

  Object.values(charts).forEach((c) => c.update?.());
}
