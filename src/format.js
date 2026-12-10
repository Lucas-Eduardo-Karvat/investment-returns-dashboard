const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 });
const compact = new Intl.NumberFormat('pt-BR', { notation: 'compact', maximumFractionDigits: 1 });

export const formatBRL = (v) => brl.format(v);
export const formatCompact = (v) => `R$ ${compact.format(v)}`;
export const formatPct = (v, digits = 1) => `${(v * 100).toFixed(digits).replace('.', ',')}%`;

/** Smoothly tweens a numeric text node to a new value. */
export function animateNumber(el, to, format, duration = 500) {
  const from = el._value ?? to;
  el._value = to;
  cancelAnimationFrame(el._raf);
  const start = performance.now();
  const tick = (now) => {
    const t = Math.min(1, (now - start) / duration);
    const eased = 1 - (1 - t) ** 3;
    el.textContent = format(from + (to - from) * eased);
    if (t < 1) el._raf = requestAnimationFrame(tick);
  };
  el._raf = requestAnimationFrame(tick);
}
