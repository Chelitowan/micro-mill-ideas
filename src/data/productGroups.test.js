import assert from 'node:assert/strict';
import test from 'node:test';
import { getProductGroup, groupProducts, sortProducts } from './productGroups.js';

function product(id, name, category, description = '') {
  return { id, name, category, description };
}

test('clasifica los productos por material', () => {
  assert.equal(getProductGroup(product(1, 'Remera modal', 'Prendas')), 'textil');
  assert.equal(getProductGroup(product(2, 'Buzo canguro', 'Prendas')), 'textil');
  assert.equal(getProductGroup(product(3, 'Taza de polímero', 'Objetos')), 'sublimable');
  assert.equal(getProductGroup(product(4, 'Taza mágica', 'Objetos')), 'ceramica');
  assert.equal(getProductGroup(product(5, 'Jarro térmico de polímero', 'Objetos')), 'sublimable');
  assert.equal(getProductGroup(product(6, 'Termo 1 litro', 'Metal')), 'metal');
  assert.equal(getProductGroup(product(7, 'Producto sin material', '')), 'otros');
});

test('respeta un grupo asignado explícitamente', () => {
  assert.equal(getProductGroup({ name: 'Taza rara', group: 'ceramica', category: 'Objetos' }), 'ceramica');
});

test('ordena textil, sublimables, cerámica y metal en ese orden', () => {
  const products = [
    product(24, 'Chop esmerilado', 'Objetos'),
    product(12, 'Chomba de algodón', 'Prendas'),
    product(23, 'Taza mágica', 'Objetos'),
    product(1, 'Remera de algodón', 'Prendas'),
    product(30, 'Jarro de metal', 'Metal'),
    product(19, 'Remera modal', 'Prendas'),
    product(4, 'Taza de polímero', 'Objetos'),
    product(2, 'Buzo canguro', 'Prendas'),
    product(3, 'Campera de algodón adulto', 'Prendas')
  ];

  assert.deepEqual(
    sortProducts(products).map((item) => item.id),
    [19, 1, 12, 2, 3, 4, 24, 23, 30]
  );
});

test('arma las secciones con etiquetas y sin grupos vacíos', () => {
  const products = [
    product(4, 'Taza de polímero', 'Objetos'),
    product(19, 'Remera modal', 'Prendas'),
    product(23, 'Taza mágica', 'Objetos')
  ];

  assert.deepEqual(
    groupProducts(products).map((group) => [group.label, group.products.length]),
    [['Textil', 1], ['Sublimables', 1], ['Cerámica', 1]]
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
