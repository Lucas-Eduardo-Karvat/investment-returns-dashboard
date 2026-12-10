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

/** Parses pt-BR user input ("1.000,50" or "10.5") into a number. Returns NaN if invalid. */
export function parseDecimal(text) {
  const s = String(text).trim();
  if (!s) return NaN;
  const normalized = s.includes(',') ? s.replace(/\./g, '').replace(',', '.') : s;
  return Number(normalized);
}

/** Formats an integer with pt-BR thousand separators: 1000000 -> "1.000.000". */
export const groupDigits = (digits) => {
  const clean = String(digits).replace(/\D/g, '').replace(/^0+(?=\d)/, '').slice(0, 12);
  return clean ? Number(clean).toLocaleString('pt-BR') : '';
};

/** Parses a value produced by a currency input ("1.000" -> 1000). */
export const parseCurrency = (text) => Number(String(text).replace(/\D/g, '')) || 0;

/** Makes a text input show thousand separators while typing, keeping the caret stable. */
export function bindCurrencyInput(el, onChange) {
  el.addEventListener('input', () => {
    const caret = el.selectionStart ?? el.value.length;
    const digitsBefore = el.value.slice(0, caret).replace(/\D/g, '').length;
    el.value = groupDigits(el.value);
    let pos = 0;
    let seen = 0;
    while (pos < el.value.length && seen < digitsBefore) if (/\d/.test(el.value[pos++])) seen++;
    el.setSelectionRange(pos, pos);
    onChange();
  });
  el.addEventListener('focus', () => el.select());
}
