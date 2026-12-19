import assert from 'node:assert/strict';
import test from 'node:test';
import { getProductGroup, groupProducts, sortProducts } from './productGroups.js';

function product(id, name, category, description = '') {
  return { id, name, category, description };
}

test('clasifica el textil según pidió el negocio', () => {
  const names = [
    'Remera spun adulto',
    'Remera modal',
    'Remera de algodón',
    'Chomba de algodón',
    'Buzo canguro',
    'Campera de algodón adulto',
    'Almohadón 30 × 30',
    'Bolso morral',
    'Botinero',
    'Cartucheras',
    'Mochilas',
    'Set de jardín',
    'Palanquera'
  ];

  for (const name of names) {
    assert.equal(getProductGroup(product(1, name, 'Objetos')), 'textil', name);
  }
});

test('clasifica polímero, cerámica, metal y otros', () => {
  assert.equal(getProductGroup(product(1, 'Taza de polímero', 'Objetos')), 'polimero');
  assert.equal(getProductGroup(product(2, 'Mate de polímero', 'Objetos')), 'polimero');
  assert.equal(getProductGroup(product(3, 'Jarro térmico de polímero', 'Objetos')), 'polimero');
  assert.equal(getProductGroup(product(4, 'Llavero camiseta', 'Accesorios')), 'polimero');
  assert.equal(getProductGroup(product(5, 'Medallas de polímero', 'Accesorios')), 'polimero');
  assert.equal(getProductGroup(product(6, 'Rompecabezas de polímero', 'Objetos')), 'polimero');

  assert.equal(getProductGroup(product(7, 'Taza mágica', 'Objetos')), 'ceramica');
  assert.equal(getProductGroup(product(8, 'Termo 1 litro', 'Metal')), 'metal');

  assert.equal(getProductGroup(product(9, 'Cartón sublimable A4', 'Objetos')), 'otros');
  assert.equal(getProductGroup(product(10, 'Stickers', 'Accesorios')), 'otros');
  assert.equal(getProductGroup(product(11, 'Producto sin material', '')), 'otros');
});

test('respeta un grupo asignado explícitamente', () => {
  assert.equal(getProductGroup({ name: 'Taza rara', group: 'ceramica', category: 'Objetos' }), 'ceramica');
});

test('agrupa por la sección elegida aunque el nombre sugiera otra', () => {
  const products = [
    { id: 1, name: 'Remera de algodón', category: 'Prendas', group: 'otros' }
  ];

  assert.deepEqual(groupProducts(products).map((group) => group.key), ['otros']);
});

test('ordena textil, polímero, cerámica, metal y otros en ese orden', () => {
  const products = [
    product(24, 'Chop esmerilado', 'Objetos'),
    product(12, 'Chomba de algodón', 'Prendas'),
    product(23, 'Taza mágica', 'Objetos'),
    product(1, 'Remera de algodón', 'Prendas'),
    product(30, 'Jarro de metal', 'Metal'),
    product(19, 'Remera modal', 'Prendas'),
    product(4, 'Taza de polímero', 'Objetos'),
    product(2, 'Buzo canguro', 'Prendas'),
    product(3, 'Campera de algodón adulto', 'Prendas'),
    product(6, 'Cartón sublimable A4', 'Objetos')
  ];

  assert.deepEqual(
    sortProducts(products).map((item) => item.id),
    [19, 1, 12, 2, 3, 4, 23, 30, 6, 24]
  );
});

test('arma las secciones con etiquetas y sin grupos vacíos', () => {
  const products = [
    product(4, 'Taza de polímero', 'Objetos'),
    product(19, 'Remera modal', 'Prendas'),
    product(23, 'Taza mágica', 'Objetos'),
    product(30, 'Termo 1 litro', 'Metal'),
    product(6, 'Cartón sublimable A4', 'Objetos'),
    product(7, 'Stickers', 'Accesorios')
  ];

  assert.deepEqual(
    groupProducts(products).map((group) => [group.label, group.products.length]),
    [['Textil', 1], ['Polímero', 1], ['Cerámica', 1], ['Metal', 1], ['Otros', 2]]
  );
});

test('no modifica el arreglo original', () => {
  const products = [
    product(2, 'Buzo canguro', 'Prendas'),
    product(1, 'Remera modal', 'Prendas')
  ];
  const original = products.map((item) => item.id);

  sortProducts(products);

  assert.deepEqual(products.map((item) => item.id), original);
});
