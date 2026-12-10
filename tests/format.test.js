import { test } from 'node:test';
import assert from 'node:assert/strict';
import { groupDigits, parseCurrency, parseDecimal } from '../src/format.js';

test('groupDigits adds pt-BR thousand separators', () => {
  assert.equal(groupDigits('1000'), '1.000');
  assert.equal(groupDigits('1234567'), '1.234.567');
  assert.equal(groupDigits('abc'), '');
  assert.equal(groupDigits('0007'), '7');
});

test('parseCurrency reads grouped values', () => {
  assert.equal(parseCurrency('1.234.567'), 1234567);
  assert.equal(parseCurrency(''), 0);
});

test('parseDecimal accepts comma and dot decimals', () => {
  assert.equal(parseDecimal('10,5'), 10.5);
  assert.equal(parseDecimal('10.5'), 10.5);
  assert.equal(parseDecimal('1.000,25'), 1000.25);
  assert.ok(Number.isNaN(parseDecimal('')));
});
