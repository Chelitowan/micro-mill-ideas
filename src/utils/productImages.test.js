import assert from 'node:assert/strict';
import test from 'node:test';
import { getProductImageContentType, getProductImages } from './productImages.js';

test('uses the product gallery and falls back to its legacy image', () => {
  assert.deepEqual(getProductImages({
    image: 'cover.jpg',
    images: ['front.jpg', 'back.jpg']
  }), ['front.jpg', 'back.jpg']);
  assert.deepEqual(getProductImages({ image: 'cover.jpg', images: [] }), ['cover.jpg']);
  assert.deepEqual(getProductImages({ image: '', images: [] }), []);
});

test('accepts iPhone HEIC files and rejects unsupported formats', () => {
  assert.equal(getProductImageContentType({ name: 'photo.HEIC', type: '' }), 'image/heic');
  assert.equal(getProductImageContentType({ name: 'photo.jpg', type: 'image/jpeg' }), 'image/jpeg');
  assert.equal(getProductImageContentType({ name: 'art.svg', type: 'image/svg+xml' }), '');
});
