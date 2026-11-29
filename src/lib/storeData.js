import { supabase } from './supabase';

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
  const image = typeof product.image === 'string' ? product.image.trim() : '';

  if (!name || name.length > 120) {
    throw new Error('El nombre del producto debe tener entre 1 y 120 caracteres.');
  }
  if (!Number.isFinite(price) || price < 0 || price > 9999999999.99) {
    throw new Error('Ingresá un precio válido.');
  }
  if (image && /^https:\/\//i.test(image)) {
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
      !/^[\w./-]+\.(png|jpe?g|webp)$/i.test(image) ||
      image.split(/[\\/]/).includes('..'))
  ) {
    throw new Error('Usá una URL HTTPS o el nombre/ruta de una imagen local válida.');
  }

  return {
    name,
    category,
    description,
    price,
    image,
    active: product.active !== false
  };
}

export async function fetchProducts() {
  const { data, error } = await getClient()
    .from('products')
    .select('id, name, category, description, price, image, active')
    .order('id');

  throwIfError(error, 'No se pudo cargar el catálogo');

  return data.map((product) => ({
    ...product,
    price: Number(product.price),
    active: Boolean(product.active)
  }));
}

export async function saveProduct(product) {
  const client = getClient();
  const values = validateProduct(product);
  const query = product.id === undefined || product.id === null
    ? client.from('products').insert(values)
    : client.from('products').update(values).eq('id', product.id);
  const { data, error } = await query
    .select('id, name, category, description, price, image, active')
    .single();

  throwIfError(error, 'No se pudo guardar el producto');

  return { ...data, price: Number(data.price), active: Boolean(data.active) };
}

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
