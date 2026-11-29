import test from 'node:test';
import assert from 'node:assert/strict';
import { formatMoney, formatPriceInput, parsePriceInput } from './format.js';

test('parsea precios en formato argentino', () => {
  assert.equal(parsePriceInput('23.000'), 23000);
  assert.equal(parsePriceInput('23.000,50'), 23000.5);
  assert.equal(parsePriceInput('1.234.567,89'), 1234567.89);
  assert.equal(parsePriceInput('23000'), 23000);
  assert.equal(parsePriceInput('23,5'), 23.5);
  assert.equal(parsePriceInput('23.5'), 23.5);
});

test('rechaza precios inválidos', () => {
  assert.ok(Number.isNaN(parsePriceInput('')));
  assert.ok(Number.isNaN(parsePriceInput('abc')));
  assert.ok(Number.isNaN(parsePriceInput('-5')));
  assert.ok(Number.isNaN(parsePriceInput('23,50,60')));
});

test('formatea para mostrar y para el campo de carga', () => {
  assert.equal(formatPriceInput(23000), '23.000');
  assert.equal(formatPriceInput(23000.5), '23.000,5');
  assert.match(formatMoney(23000), /23\.000/);
});
