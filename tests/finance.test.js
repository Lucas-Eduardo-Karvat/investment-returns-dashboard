import { test } from 'node:test';
import assert from 'node:assert/strict';
import { annualToMonthly, irRate, simulate, summarize, towerSeries, yearlyBreakdown } from '../src/finance.js';

const close = (a, b, eps = 1e-6) => assert.ok(Math.abs(a - b) < eps, `${a} !~ ${b}`);

test('annualToMonthly compounds back to the annual rate', () => {
  close((1 + annualToMonthly(0.12)) ** 12, 1.12);
});

test('irRate follows the regressive table', () => {
  assert.equal(irRate(180), 0.225);
  assert.equal(irRate(181), 0.2);
  assert.equal(irRate(361), 0.175);
  assert.equal(irRate(721), 0.15);
});

test('lump sum grows at the annual rate without tax', () => {
  const pts = simulate({ initial: 1000, monthly: 0, annualRate: 0.12, months: 12, tax: 'none' });
  close(pts.at(-1).gross, 1120);
  close(pts.at(-1).net, 1120);
});

test('zero rate keeps balance equal to invested amount', () => {
  const s = summarize(simulate({ initial: 500, monthly: 100, annualRate: 0, months: 10, tax: 'none' }));
  close(s.gross, 1500);
  close(s.invested, 1500);
  close(s.returnPct, 0);
});

test('regressive tax applies 15% after two years', () => {
  const s = summarize(simulate({ initial: 1000, monthly: 0, annualRate: 0.1, months: 36 }));
  close(s.tax, (s.gross - 1000) * 0.15);
});

test('real value is lower than nominal when inflation is positive', () => {
  const s = summarize(simulate({ initial: 1000, monthly: 0, annualRate: 0.1, months: 24, inflation: 0.05, tax: 'none' }));
  assert.ok(s.real < s.net);
});

test('yearlyBreakdown returns one row per year', () => {
  const rows = yearlyBreakdown(simulate({ initial: 0, monthly: 100, annualRate: 0.1, months: 36 }));
  assert.equal(rows.length, 3);
  assert.equal(rows[2].invested, 3600);
});

test('annual contributions are made once every 12 months', () => {
  const pts = simulate({ initial: 0, monthly: 1200, frequency: 'annual', annualRate: 0, months: 36, tax: 'none' });
  assert.equal(pts.at(-1).invested, 3600);
  assert.equal(pts[11].invested, 0);
  assert.equal(pts[12].invested, 1200);
});

test('monthly interest is the gross gain of each month', () => {
  const pts = simulate({ initial: 1000, monthly: 0, annualRate: 0.12, months: 12, tax: 'none' });
  close(pts[1].interest, 1000 * annualToMonthly(0.12));
  const total = pts.reduce((sum, p) => sum + p.interest, 0);
  close(total, pts.at(-1).gross - 1000);
});

test('summary exposes first, last and average monthly interest', () => {
  const s = summarize(simulate({ initial: 1000, monthly: 100, annualRate: 0.1, months: 24, tax: 'none' }));
  assert.ok(s.lastMonthInterest > s.firstMonthInterest);
  assert.ok(s.avgMonthlyInterest > s.firstMonthInterest && s.avgMonthlyInterest < s.lastMonthInterest);
});

test('towerSeries is monthly up to 24 months and yearly beyond', () => {
  const pts = simulate({ initial: 1000, monthly: 100, annualRate: 0.1, months: 60, tax: 'none' });
  const monthly = towerSeries(pts, 12);
  assert.equal(monthly.length, 12);
  assert.equal(monthly[0].label, 'Mês 1');
  close(monthly[0].yield, pts[1].interest);

  const yearly = towerSeries(pts, 60);
  assert.equal(yearly.length, 5);
  assert.equal(yearly[1].label, 'Ano 2');
  const sum = pts.slice(13, 25).reduce((s, p) => s + p.interest, 0);
  close(yearly[1].yield, sum);
});

test('towerSeries clamps the window to the simulation length', () => {
  const pts = simulate({ initial: 1000, monthly: 0, annualRate: 0.1, months: 6, tax: 'none' });
  assert.equal(towerSeries(pts, 24).length, 6);
});

test('documented example: R$ 10.000 + R$ 1.000/month, 10 years, 12% p.a., regressive IR', () => {
  const pts = simulate({ initial: 10000, monthly: 1000, annualRate: 0.12, months: 120, inflation: 0.045 });
  const s = summarize(pts);
  assert.equal(s.invested, 130000);
  assert.equal(Math.round(s.gross), 252989);
  assert.equal(Math.round(s.tax), 18549);
  assert.equal(Math.round(s.net), 234439);
  assert.equal(Math.round(s.real), 150962);
  close(s.firstMonthInterest, 94.89, 0.01);
  close(s.lastMonthInterest, 2368.59, 0.01);
});
