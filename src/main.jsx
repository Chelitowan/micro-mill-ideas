import React, { useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { getProductImages, seedProducts } from './data/products';
import { sortProducts } from './data/productGroups';
import { Header } from './components/Header';
import { Footer } from './components/Footer';
import { Storefront } from './components/Storefront';
import { AdminPanel } from './components/AdminPanel';
import { isSupabaseConfigured, supabase } from './lib/supabase';
import {
  createOrder,
  deactivateProduct,
  deleteProduct,
  deleteOrder,
  fetchOrders,
  fetchProducts,
  saveProduct,
  updateOrderStatus
} from './lib/storeData';
import './style.css';

function getErrorMessage(error, fallback) {
  return error instanceof Error ? error.message : fallback;
}

function App() {
  const [products, setProducts] = useState(seedProducts);
  const [productsLoading, setProductsLoading] = useState(isSupabaseConfigured);
  const [productsError, setProductsError] = useState('');
  const [orders, setOrders] = useState([]);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [ordersError, setOrdersError] = useState('');
  const [legacyCleanupError, setLegacyCleanupError] = useState('');
  const [search, setSearch] = useState('');
  const [adminOpen, setAdminOpen] = useState(false);
  const [admin, setAdmin] = useState(false);
  const [tab, setTab] = useState('products');
  const [cart, setCart] = useState([]);
  const [customer, setCustomer] = useState({ name: '', phone: '', notes: '' });

  useEffect(() => {
    try {
      window.localStorage.removeItem('mill-orders');
      window.localStorage.removeItem('mill-admin-pass');
    } catch (error) {
      setLegacyCleanupError(getErrorMessage(
        error,
        'No se pudieron eliminar los datos heredados del navegador.'
      ));
    }
  }, []);

  useEffect(() => {
    if (!isSupabaseConfigured) return undefined;
    let active = true;

    setProductsLoading(true);
    setProductsError('');
    fetchProducts()
      .then((data) => {
        if (active) setProducts(data);
      })
      .catch((error) => {
        if (active) {
          setProducts([]);
          setProductsError(getErrorMessage(error, 'No se pudo cargar el catálogo.'));
        }
      })
      .finally(() => {
        if (active) setProductsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [admin]);

  useEffect(() => {
    if (!adminOpen || !admin || !isSupabaseConfigured) {
      setOrders([]);
      setOrdersError('');
      setOrdersLoading(false);
      return undefined;
    }

    let active = true;
    setOrdersLoading(true);
    setOrdersError('');
    fetchOrders()
      .then((data) => {
        if (active) setOrders(data);
      })
      .catch((error) => {
        if (active) {
          setOrders([]);
          setOrdersError(getErrorMessage(error, 'No se pudieron cargar los pedidos.'));
        }
      })
      .finally(() => {
        if (active) setOrdersLoading(false);
      });

    return () => {
      active = false;
    };
  }, [adminOpen, admin]);

  const visibleProducts = useMemo(
    () => sortProducts(products.filter((product) =>
      product.active &&
      (product.name + product.category).toLowerCase().includes(search.toLowerCase())
    )),
    [products, search]
  );
  const total = useMemo(
    () => cart.reduce((sum, item) => {
      const currentProduct = products.find((product) => product.id === item.id);
      return sum + (currentProduct?.price ?? item.price) * item.qty;
    }, 0),
    [cart, products]
  );

  function addToCart(product) {
    setCart((current) => {
      const found = current.find((item) => item.id === product.id);
      return found
        ? current.map((item) => item.id === product.id
            ? { ...item, qty: item.qty + 1, price: product.price }
            : item)
        : [...current, { ...product, qty: 1 }];
    });
  }

  function openAdmin() {
    setAdminOpen(true);
    setAdmin(false);
    setTab('products');
  }

  async function handleSaveProduct(product) {
    const { product: savedProduct, warning } = await saveProduct(product);
    setProducts((current) => {
      const exists = current.some((item) => item.id === savedProduct.id);
      const updated = exists
        ? current.map((item) => item.id === savedProduct.id ? savedProduct : item)
        : [...current, savedProduct];
      return sortProducts(updated);
    });
    return warning;
  }

  async function handleDeactivateProduct(id) {
    await deactivateProduct(id);
    setProducts((current) =>
      current.map((product) => product.id === id ? { ...product, active: false } : product)
    );
  }

  async function handleDeleteProduct(product) {
    const warning = await deleteProduct(product.id, getProductImages(product));
    setProducts((current) => current.filter((item) => item.id !== product.id));
    return warning;
  }

  async function handleCreateOrder(order) {
    return createOrder(order);
  }

  async function handleUpdateOrderStatus(id, status) {
    await updateOrderStatus(id, status);
    setOrders((current) =>
      current.map((order) => order.id === id ? { ...order, status } : order)
    );
  }

  async function handleDeleteOrder(id) {
    await deleteOrder(id);
    setOrders((current) => current.filter((order) => order.id !== id));
  }

  async function closeAdmin() {
    if (supabase) {
      const { error } = await supabase.auth.signOut();
      if (error) throw new Error(`No se pudo cerrar la sesión: ${error.message}`);
    }
    setAdmin(false);
    setAdminOpen(false);
    setOrders([]);
  }

  return (
    <>
      <Header />
      {!isSupabaseConfigured && (
        <p className="setupNotice" role="status">
          Supabase todavía no está conectado. El catálogo de demostración se muestra, pero los
          pedidos y el acceso administrativo estarán deshabilitados hasta configurar el proyecto.
        </p>
      )}
      {legacyCleanupError && <p className="formError legacyCleanupNotice" role="alert">{legacyCleanupError}</p>}
      {!adminOpen ? (
        <Storefront
          visibleProducts={visibleProducts}
          productsLoading={productsLoading}
          productsError={productsError}
          canSubmitOrder={isSupabaseConfigured}
          search={search}
          onSearchChange={setSearch}
          cart={cart}
          setCart={setCart}
          customer={customer}
          setCustomer={setCustomer}
          total={total}
          onAddToCart={addToCart}
          onCreateOrder={handleCreateOrder}
        />
      ) : (
        <AdminPanel
          isLoggedIn={admin}
          onLogin={setAdmin}
          tab={tab}
          onTabChange={setTab}
          products={products}
          productsLoading={productsLoading}
          productsError={productsError}
          onSaveProduct={handleSaveProduct}
          onDeactivateProduct={handleDeactivateProduct}
          onDeleteProduct={handleDeleteProduct}
          orders={orders}
          ordersLoading={ordersLoading}
          ordersError={ordersError}
          onUpdateOrderStatus={handleUpdateOrderStatus}
          onDeleteOrder={handleDeleteOrder}
          onClose={closeAdmin}
        />
      )}
      <Footer onAdminOpen={openAdmin} />
    </>
  );
}

createRoot(document.getElementById('root')).render(<App />);
