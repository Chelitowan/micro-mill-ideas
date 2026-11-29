import { useEffect, useRef, useState } from 'react';
import { Package, ClipboardList, Plus, Trash2, X } from 'lucide-react';
import { isSupabaseConfigured, supabase, supabaseConfigMessage } from '../lib/supabase';
import { formatMoney, formatPriceInput, parsePriceInput } from '../utils/format';

export function AdminPanel({
  isLoggedIn,
  onLogin,
  tab,
  onTabChange,
  products,
  productsLoading,
  productsError,
  onSaveProduct,
  onDeactivateProduct,
  orders,
  ordersLoading,
  ordersError,
  onUpdateOrderStatus,
  onDeleteOrder,
  onClose
}) {
  const [adminEmail, setAdminEmail] = useState('');
  const [adminPass, setAdminPass] = useState('');
  const [loginError, setLoginError] = useState('');
  const [actionError, setActionError] = useState('');
  const [loginPending, setLoginPending] = useState(false);
  const [savingProduct, setSavingProduct] = useState(false);
  const [editing, setEditing] = useState(null);
  const editFormRef = useRef(null);
  const editingId = editing?.id;

  useEffect(() => {
    if (!editFormRef.current) return;

    editFormRef.current.scrollIntoView({
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
      block: 'start'
    });
  }, [editingId, Boolean(editing)]);

  async function login(event) {
    event.preventDefault();
    setLoginError('');

    if (!isSupabaseConfigured || !supabase) {
      setLoginError(supabaseConfigMessage);
      return;
    }

    setLoginPending(true);
    try {
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: adminEmail.trim(),
        password: adminPass
      });

      if (signInError) {
        setLoginError(signInError.message);
        return;
      }

      const { data: hasAdminRole, error: roleError } = await supabase.rpc('is_admin');
      if (roleError || hasAdminRole !== true) {
        const { error: signOutError } = await supabase.auth.signOut();
        const permissionMessage = roleError
          ? `No se pudo verificar el permiso de administración: ${roleError.message}`
          : 'Esta cuenta no tiene permisos de administración.';
        setLoginError(signOutError
          ? `${permissionMessage} No se pudo cerrar la sesión: ${signOutError.message}`
          : permissionMessage);
        return;
      }

      onLogin(true);
      setAdminPass('');
    } catch (error) {
      setLoginError(error instanceof Error ? error.message : 'No se pudo iniciar sesión.');
    } finally {
      setLoginPending(false);
    }
  }

  async function saveProduct(event) {
    event.preventDefault();
    setActionError('');
    const price = parsePriceInput(editing.price);
    if (!Number.isFinite(price) || price < 0 || price > 9999999999.99) {
      setActionError('Ingresá un precio válido. Ejemplo: 23.000 o 23.000,50.');
      return;
    }

    setSavingProduct(true);
    try {
      await onSaveProduct({
        ...editing,
        price,
        active: editing.active !== false
      });
      setEditing(null);
    } catch (error) {
      setActionError(error.message);
    } finally {
      setSavingProduct(false);
    }
  }

  async function hideProduct(product) {
    if (!window.confirm(`¿Ocultar "${product.name}" del catálogo?`)) return;
    setActionError('');

    try {
      await onDeactivateProduct(product.id);
    } catch (error) {
      setActionError(error.message);
    }
  }

  async function changeOrderStatus(orderId, status) {
    setActionError('');
    try {
      await onUpdateOrderStatus(orderId, status);
    } catch (error) {
      setActionError(error.message);
    }
  }

  async function removeOrder(order) {
    if (!window.confirm(`¿Eliminar el pedido de ${order.customer.name} y sus datos personales?`)) return;
    setActionError('');

    try {
      await onDeleteOrder(order.id);
    } catch (error) {
      setActionError(error.message);
    }
  }

  async function closePanel() {
    setActionError('');
    try {
      await onClose();
    } catch (error) {
      setActionError(error.message);
    }
  }

  return (
    <main className="adminPage">
      <div className="adminHeader">
        <div>
          <span className="eyebrow">PANEL PRIVADO</span>
          <h1>Administración</h1>
        </div>
        <button type="button" className="outline" onClick={closePanel}>Volver a la tienda</button>
      </div>

      {actionError && <p className="formError" role="alert">{actionError}</p>}
      {!isLoggedIn ? (
        <form className="login" onSubmit={login} aria-busy={loginPending}>
          <h2>Ingresar</h2>
          {!isSupabaseConfigured && <p className="formError" role="alert">{supabaseConfigMessage}</p>}
          {loginError && <p className="formError" role="alert">{loginError}</p>}
          <input
            type="email"
            autoComplete="username"
            placeholder="Correo del administrador"
            value={adminEmail}
            onChange={(event) => setAdminEmail(event.target.value)}
            required
            disabled={!isSupabaseConfigured || loginPending}
          />
          <input
            type="password"
            autoComplete="current-password"
            placeholder="Contraseña"
            value={adminPass}
            onChange={(event) => setAdminPass(event.target.value)}
            required
            disabled={!isSupabaseConfigured || loginPending}
          />
          <button className="primary full" disabled={!isSupabaseConfigured || loginPending}>
            {loginPending ? 'Verificando…' : 'Ingresar'}
          </button>
        </form>
      ) : (
        <>
          <div className="adminTabs">
            <button
              type="button"
              className={tab === 'products' ? 'selected' : ''}
              onClick={() => onTabChange('products')}
            >
              <Package size={17} /> Productos
            </button>
            <button
              type="button"
              className={tab === 'orders' ? 'selected' : ''}
              onClick={() => onTabChange('orders')}
            >
              <ClipboardList size={17} /> Pedidos ({orders.length})
            </button>
          </div>

          {tab === 'products' ? (
            <>
              <div className="adminListHead">
                <h2>Productos</h2>
                <button
                  type="button"
                  className="primary"
                  onClick={() => setEditing({
                    name: '',
                    category: 'Prendas',
                    price: formatPriceInput(0),
                    description: '',
                    image: '',
                    active: true
                  })}
                >
                  <Plus size={17} /> Nuevo
                </button>
              </div>

              {editing && (
                <form ref={editFormRef} className="editForm" onSubmit={saveProduct}>
                  <div className="editGrid">
                    <input
                      placeholder="Nombre"
                      value={editing.name}
                      onChange={(event) => setEditing({ ...editing, name: event.target.value })}
                      required
                    />
                    <input
                      placeholder="Categoría"
                      value={editing.category}
                      onChange={(event) => setEditing({ ...editing, category: event.target.value })}
                    />
                    <input
                      type="text"
                      inputMode="decimal"
                      placeholder="Precio (ej: 23.000)"
                      value={editing.price}
                      onChange={(event) => setEditing({ ...editing, price: event.target.value })}
                      onBlur={() => setEditing((current) => {
                        const parsed = parsePriceInput(current.price);
                        return Number.isFinite(parsed) && parsed >= 0
                          ? { ...current, price: formatPriceInput(parsed) }
                          : current;
                      })}
                    />
                    <input
                      placeholder="URL HTTPS o nombre de imagen local"
                      value={editing.image}
                      onChange={(event) => setEditing({ ...editing, image: event.target.value })}
                    />
                  </div>
                  <small className="priceHint">
                    Formato argentino: punto para miles y coma para decimales. Ej: 23.000 o 23.000,50
                  </small>
                  <textarea
                    placeholder="Descripción"
                    value={editing.description}
                    onChange={(event) => setEditing({ ...editing, description: event.target.value })}
                  />
                  <label>
                    <input
                      type="checkbox"
                      checked={editing.active}
                      onChange={(event) => setEditing({ ...editing, active: event.target.checked })}
                    />
                    {' '}Visible en catálogo
                  </label>
                  <div>
                    <button className="primary" disabled={savingProduct}>
                      {savingProduct ? 'Guardando…' : 'Guardar'}
                    </button>
                    {' '}
                    <button type="button" className="outline" disabled={savingProduct} onClick={() => setEditing(null)}>
                      Cancelar
                    </button>
                  </div>
                </form>
              )}

              {productsError && <p className="formError" role="alert">{productsError}</p>}
              {productsLoading ? (
                <p className="empty" role="status">Cargando productos…</p>
              ) : (
                <div className="adminRows">
                  {products.map((product) => (
                    <div className="adminRow" key={product.id}>
                      <div>
                        <b>{product.name}</b>
                        <small>
                          {product.category} · {product.price ? formatMoney(product.price) : 'Precio a consultar'} · {product.active ? 'Visible' : 'Oculto'}
                        </small>
                      </div>
                      <button type="button" className="outline" onClick={() => setEditing({ ...product, price: formatPriceInput(product.price) })}>
                        Editar
                      </button>
                      <button
                        type="button"
                        className="danger"
                        aria-label={`Ocultar ${product.name}`}
                        onClick={() => hideProduct(product)}
                      >
                        <X size={16} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </>
          ) : (
            <>
              <h2>Pedidos recibidos</h2>
              {ordersError && <p className="formError" role="alert">{ordersError}</p>}
              {ordersLoading ? (
                <p className="empty" role="status">Cargando pedidos…</p>
              ) : orders.length ? orders.map((order) => (
                <article className="orderCard" key={order.id}>
                  <div className="orderCardTop">
                    <div>
                      <b>{order.customer.name}</b>
                      <small>{order.date}</small>
                    </div>
                    <button
                      type="button"
                      className="danger"
                      aria-label={`Eliminar pedido de ${order.customer.name}`}
                      onClick={() => removeOrder(order)}
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                  <p>{order.items.map((item) => `${item.name} × ${item.qty}`).join(' · ')}</p>
                  <strong>{formatMoney(order.total)}</strong>
                  <p>WhatsApp: {order.customer.phone}</p>
                  <p>{order.customer.notes}</p>
                  <select
                    value={order.status}
                    onChange={(event) => changeOrderStatus(order.id, event.target.value)}
                  >
                    <option>Nuevo</option>
                    <option>Confirmado</option>
                    <option>En producción</option>
                    <option>Entregado</option>
                    <option>Cancelado</option>
                  </select>
                </article>
              )) : (
                <p className="empty">Todavía no hay pedidos en la base de datos.</p>
              )}
            </>
          )}
        </>
      )}
    </main>
  );
}
