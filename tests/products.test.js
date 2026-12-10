import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildProducts } from '../src/products.js';

const rates = { selic: 0.15, cdi: 0.149, ipca: 0.045 };

test('builds all six products with positive rates', () => {
  const list = buildProducts(rates);
  assert.equal(list.length, 6);
  assert.ok(list.every((p) => p.annualRate > 0));
});

test('LCI/LCA is tax exempt and CDB is taxed', () => {
  const byId = Object.fromEntries(buildProducts(rates).map((p) => [p.id, p]));
  assert.equal(byId.lci.tax, 'none');
  assert.equal(byId.cdb.tax, 'regressive');
});

test('savings uses 70% of Selic when Selic is at or below 8.5%', () => {
  const p = buildProducts({ ...rates, selic: 0.08 }).find((x) => x.id === 'poupanca');
  assert.ok(Math.abs(p.annualRate - 0.056) < 1e-9);
});
