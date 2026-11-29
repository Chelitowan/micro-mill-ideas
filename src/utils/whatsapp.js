import { WA_NUMBER } from '../config.js';

export function buildWhatsappMessage(orderId, items, notes) {
  const itemsText = items.map((item) => `• ${item.name} x${item.qty}`).join('\n');
  const cleanNotes = typeof notes === 'string' ? notes.trim() : '';

  return [
    'Hola M.I.L.L. Ideas!',
    `Registré el pedido ${orderId}.`,
    '',
    itemsText,
    '',
    `Comentarios: ${cleanNotes || 'Sin comentarios'}`,
    '',
    '¿Me confirman disponibilidad y plazo?'
  ].join('\n');
}

export function buildWhatsappUrl(orderId, items, notes) {
  return `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(
    buildWhatsappMessage(orderId, items, notes)
  )}`;
}
