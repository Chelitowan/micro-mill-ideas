import { productImagesBucket, supabase } from './supabase';
import {
  getProductImageContentType,
  MAX_PRODUCT_IMAGES,
  MAX_PRODUCT_IMAGE_SIZE
} from '../utils/productImages';
import { PRODUCT_GROUP_OPTIONS } from '../data/productGroups';

function getClient() {
  if (!supabase) {
    throw new Error('Supabase no está configurado. No se pudo completar la operación.');
  }

  return supabase;
}

function throwIfError(error, message) {
  if (error) {
    throw new Error(`${message}: ${error.message}`);
  }
}

function validateProduct(product) {
  const name = typeof product.name === 'string' ? product.name.trim() : '';
  const category = typeof product.category === 'string' ? product.category.trim() : '';
  const description = typeof product.description === 'string' ? product.description.trim() : '';
  const price = Number(product.price);
  const group = typeof product.group === 'string' ? product.group : '';
  const images = Array.isArray(product.images) ? product.images : [];
  const image = typeof product.image === 'string' ? product.image.trim() : '';

  if (!name || name.length > 120) {
    throw new Error('El nombre del producto debe tener entre 1 y 120 caracteres.');
  }
  if (!Number.isFinite(price) || price < 0 || price > 9999999999.99) {
    throw new Error('Ingresá un precio válido.');
  }
  if (!PRODUCT_GROUP_OPTIONS.some((option) => option.value === group)) {
    throw new Error('Elegí una sección válida para el producto.');
  }
  if (images.length > MAX_PRODUCT_IMAGES) {
    throw new Error(`Cada producto puede tener hasta ${MAX_PRODUCT_IMAGES} fotos.`);
  }
  for (const value of images) {
    if (typeof value !== 'string' || !value.trim()) {
      throw new Error('Las fotos del producto no son válidas.');
    }
    validateProductImage(value.trim());
  }
  if (image) validateProductImage(image);

  return {
    name,
    category,
    product_group: group,
    description,
    price,
    image,
    images,
    active: product.active !== false
  };
}

function validateProductImage(image) {
  if (/^https:\/\//i.test(image)) {
    try {
      const url = new URL(image);
      if (url.protocol !== 'https:' || !url.hostname || url.username || url.password) {
        throw new Error('URL HTTPS no permitida.');
      }
    } catch {
      throw new Error('La URL de imagen no es válida.');
    }
  } else if (
    image &&
    (image.startsWith('//') ||
      !/^[\w./:-]+\.(png|jpe?g|webp|gif|avif|heic|heif)$/i.test(image) ||
      image.split(/[\\/]/).includes('..'))
  ) {
    throw new Error('La imagen debe ser una URL HTTPS o un archivo de imagen válido.');
  }
}

export async function fetchProducts() {
  const { data, error } = await getClient()
    .from('products')
    .select('id, name, category, description, price, image, images, product_group, active')
    .order('id');

  throwIfError(error, 'No se pudo cargar el catálogo');

  return data.map((product) => ({
    ...product,
    group: product.product_group || undefined,
    price: Number(product.price),
    active: Boolean(product.active)
  }));
}

export async function saveProduct(product) {
  const client = getClient();
  const previousImages = Array.isArray(product.images) ? product.images : [];
  const imageFiles = Array.isArray(product.imageFiles) ? product.imageFiles : [];
  if (previousImages.length + imageFiles.length > MAX_PRODUCT_IMAGES) {
    throw new Error(`Cada producto puede tener hasta ${MAX_PRODUCT_IMAGES} fotos.`);
  }

  const uploadedImages = [];
  let savedData;
  let images;
  try {
    for (const file of imageFiles) {
      const extension = file.name.split('.').pop()?.toLowerCase();
      const contentType = getProductImageContentType(file);
      if (!contentType) {
        throw new Error(`El archivo "${file.name}" no es una imagen compatible.`);
      }
      if (file.size === 0) {
        throw new Error(`La imagen "${file.name}" está vacía.`);
      }
      if (file.size > MAX_PRODUCT_IMAGE_SIZE) {
        throw new Error(`La imagen "${file.name}" supera el límite de 8 MB.`);
      }

      const extensionOptions = MIME_EXTENSION[contentType];
      const safeExtension = extension === extensionOptions.primary || extension === extensionOptions.alternate
        ? extension
        : extensionOptions.primary;
      const uploadId = globalThis.crypto?.randomUUID?.() ||
        `${Date.now()}-${Math.random().toString(36).slice(2)}`;
      const path = `products/${uploadId}.${safeExtension}`;
      const { error: uploadError } = await client.storage
        .from(productImagesBucket)
        .upload(path, file, { cacheControl: '31536000', contentType, upsert: false });
      throwIfError(uploadError, `No se pudo subir "${file.name}"`);
      uploadedImages.push(`${productImagesBucket}/${path}`);
    }

    images = [...previousImages, ...uploadedImages];
    const values = validateProduct({
      ...product,
      image: images[0] || '',
      images
    });
    const query = product.id === undefined || product.id === null
      ? client.from('products').insert(values)
      : client.from('products').update(values).eq('id', product.id);
    const { data, error } = await query
      .select('id, name, category, description, price, image, images, product_group, active')
      .single();

    throwIfError(error, 'No se pudo guardar el producto');
    savedData = data;
  } catch (error) {
    if (uploadedImages.length) {
      const paths = uploadedImages.map((image) => image.slice(productImagesBucket.length + 1));
      let cleanupMessage = '';
      try {
        const { error: cleanupError } = await client.storage
          .from(productImagesBucket)
          .remove(paths);
        if (cleanupError) cleanupMessage = cleanupError.message;
      } catch (cleanupError) {
        cleanupMessage = cleanupError instanceof Error ? cleanupError.message : 'Error desconocido';
      }
      const message = error instanceof Error ? error.message : 'No se pudo guardar el producto.';
      if (cleanupMessage) {
        throw new Error(`${message} Además, no se pudieron limpiar las fotos subidas: ${cleanupMessage}`);
      }
    }
    throw error;
  }

  const removedImages = previousImages.filter((image) =>
    image.startsWith(`${productImagesBucket}/`) && !images.includes(image)
  );
  let warning = '';
  if (removedImages.length) {
    try {
      const paths = removedImages.map((image) => image.slice(productImagesBucket.length + 1));
      const { error: removeError } = await client.storage
        .from(productImagesBucket)
        .remove(paths);
      if (removeError) {
        warning = `El producto se guardó, pero no se pudieron eliminar algunas fotos: ${removeError.message}`;
      }
    } catch (error) {
      warning = `El producto se guardó, pero no se pudieron eliminar algunas fotos: ${error.message}`;
    }
  }

  return {
    product: {
      ...savedData,
      group: savedData.product_group,
      price: Number(savedData.price),
      active: Boolean(savedData.active)
    },
    warning
  };
}

const MIME_EXTENSION = {
  'image/jpeg': { primary: 'jpg', alternate: 'jpeg' },
  'image/png': { primary: 'png' },
  'image/webp': { primary: 'webp' },
  'image/heic': { primary: 'heic' },
  'image/heif': { primary: 'heif' }
};

export async function deactivateProduct(id) {
  const { data, error } = await getClient()
    .from('products')
    .update({ active: false })
    .eq('id', id)
    .select('id')
    .single();

  throwIfError(error, 'No se pudo ocultar el producto');
  if (!data) throw new Error('No se encontró el producto para ocultarlo.');
}

export async function deleteProduct(id, images = []) {
  const client = getClient();
  const { data, error } = await client
    .from('products')
    .delete()
    .eq('id', id)
    .select('id')
    .single();

  throwIfError(error, 'No se pudo eliminar el producto');
  if (!data) throw new Error('No se encontró el producto para eliminar.');

  const imagePaths = images
    .filter((image) => typeof image === 'string' && image.startsWith(`${productImagesBucket}/`))
    .map((image) => image.slice(productImagesBucket.length + 1));
  if (!imagePaths.length) return '';

  try {
    const { error: removeError } = await client.storage
      .from(productImagesBucket)
      .remove(imagePaths);
    if (removeError) {
      return `El producto se eliminó, pero algunas fotos quedaron en el almacenamiento: ${removeError.message}`;
    }
  } catch (removeError) {
    const message = removeError instanceof Error ? removeError.message : 'Error desconocido';
    return `El producto se eliminó, pero algunas fotos quedaron en el almacenamiento: ${message}`;
  }

  return '';
}

export async function fetchOrders() {
  const { data, error } = await getClient()
    .from('orders')
    .select(`
      id,
      customer_name,
      customer_phone,
      notes,
      total,
      status,
      created_at,
      order_items (
        product_id,
        product_name,
        unit_price,
        quantity
      )
    `)
    .order('created_at', { ascending: false });

  throwIfError(error, 'No se pudieron cargar los pedidos');

  return data.map((order) => ({
    id: order.id,
    date: new Date(order.created_at).toLocaleString('es-AR'),
    customer: {
      name: order.customer_name,
      phone: order.customer_phone,
      notes: order.notes
    },
    items: (order.order_items || []).map((item) => ({
      id: item.product_id,
      name: item.product_name,
      price: Number(item.unit_price),
      qty: item.quantity
    })),
    total: Number(order.total),
    status: order.status
  }));
}

export async function createOrder({ customer, items }) {
  const { data, error } = await getClient().rpc('create_order', {
    p_customer_name: customer.name,
    p_customer_phone: customer.phone,
    p_notes: customer.notes,
    p_items: items.map((item) => ({
      product_id: item.id,
      quantity: item.qty
    }))
  });

  throwIfError(error, 'No se pudo registrar el pedido');

  return data;
}

export async function updateOrderStatus(id, status) {
  const { data, error } = await getClient()
    .from('orders')
    .update({ status })
    .eq('id', id)
    .select('id')
    .single();

  throwIfError(error, 'No se pudo actualizar el estado del pedido');
  if (!data) throw new Error('No se encontró el pedido para actualizar.');
}

export async function deleteOrder(id) {
  const { data, error } = await getClient()
    .from('orders')
    .delete()
    .eq('id', id)
    .select('id')
    .single();

  throwIfError(error, 'No se pudo eliminar el pedido');
  if (!data) throw new Error('No se encontró el pedido para eliminar.');
}
