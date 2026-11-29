import test from 'node:test';
import assert from 'node:assert/strict';
import { buildWhatsappMessage, buildWhatsappUrl } from './whatsapp.js';

const items = [{ name: 'Remera de algodón', qty: 2 }];

test('el saludo y el número de pedido van en líneas separadas', () => {
  const lines = buildWhatsappMessage('abc-123', items, '').split('\n');
  assert.equal(lines[0], 'Hola M.I.L.L. Ideas!');
  assert.equal(lines[1], 'Registré el pedido abc-123.');
});

test('incluye los comentarios del cliente', () => {
  const message = buildWhatsappMessage('abc-123', items, '  talle M, negra  ');
  assert.match(message, /Comentarios: talle M, negra/);
});

test('avisa cuando el cliente no dejó comentarios', () => {
  const message = buildWhatsappMessage('abc-123', items, '   ');
  assert.match(message, /Comentarios: Sin comentarios/);
});

test('la URL de WhatsApp codifica el mensaje completo', () => {
  const url = buildWhatsappUrl('abc-123', items, 'logo centrado');
  assert.match(url, /^https:\/\/wa\.me\/\d+\?text=/);
  assert.match(decodeURIComponent(url), /Hola M\.I\.L\.L\. Ideas!\nRegistré el pedido abc-123\./);
  assert.match(decodeURIComponent(url), /Comentarios: logo centrado/);
});
