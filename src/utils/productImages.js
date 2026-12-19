export const MAX_PRODUCT_IMAGES = 10;
export const MAX_PRODUCT_IMAGE_SIZE = 8 * 1024 * 1024;

const MIME_TYPES_BY_EXTENSION = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
  heic: 'image/heic',
  heif: 'image/heif'
};
const SUPPORTED_MIME_TYPES = new Set(Object.values(MIME_TYPES_BY_EXTENSION));

export function getProductImages(product) {
  if (Array.isArray(product?.images) && product.images.length) return product.images;
  return product?.image ? [product.image] : [];
}

export function getProductImageContentType(file) {
  const contentType = file.type?.toLowerCase();
  if (contentType && SUPPORTED_MIME_TYPES.has(contentType)) return contentType;

  const extension = file.name.split('.').pop()?.toLowerCase();
  return MIME_TYPES_BY_EXTENSION[extension] || '';
}
