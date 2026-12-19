import { useEffect, useRef, useState } from 'react';
import { Package, ClipboardList, Plus, Trash2, X, ImagePlus, EyeOff } from 'lucide-react';
import { getProductImages, resolveProductImage } from '../data/products';
import { getProductGroup, PRODUCT_GROUP_OPTIONS } from '../data/productGroups';
import { isSupabaseConfigured, supabase, supabaseConfigMessage } from '../lib/supabase';
import { formatMoney, formatPriceInput, parsePriceInput } from '../utils/format';
import {
  getProductImageContentType,
  MAX_PRODUCT_IMAGES,
  MAX_PRODUCT_IMAGE_SIZE
} from '../utils/productImages';

function getDefaultCategory(group) {
  if (group === 'textil') return 'Prendas';
  if (group === 'metal') return 'Metal';
  if (group === 'otros') return 'Accesorios';
  return 'Objetos';
}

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
  onDeleteProduct,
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
  const [pendingImages, setPendingImages] = useState([]);
  const pendingImagesRef = useRef([]);
  const editFormRef = useRef(null);
  const editingId = editing?.id;

  useEffect(() => {
    pendingImagesRef.current = pendingImages;
  }, [pendingImages]);

  useEffect(() => () => {
    pendingImagesRef.current.forEach((image) => URL.revokeObjectURL(image.preview));
  }, []);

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
    const duplicate = products.find((product) =>
      product.id !== editing.id &&
      product.name.trim().toLowerCase() === editing.name.trim().toLowerCase() &&
      getProductGroup(product) === editing.group
    );
    if (duplicate) {
      const groupLabel = PRODUCT_GROUP_OPTIONS.find((option) => option.value === editing.group)?.label;
      setActionError(
        `"${duplicate.name}" ya tiene una tarjeta en ${groupLabel}. Elegilo en "Tipo de producto" para sumar fotos a esa tarjeta.`
      );
      return;
    }

    const price = parsePriceInput(editing.price);
    if (!Number.isFinite(price) || price < 0 || price > 9999999999.99) {
      setActionError('Ingresá un precio válido. Ejemplo: 23.000 o 23.000,50.');
      return;
    }

    setSavingProduct(true);
    try {
      const warning = await onSaveProduct({
        ...editing,
        images: editing.images,
        imageFiles: pendingImages.map((image) => image.file),
        price,
        active: editing.active !== false
      });
      setEditing(null);
      clearPendingImages();
      if (warning) setActionError(warning);
    } catch (error) {
      setActionError(error.message);
    } finally {
      setSavingProduct(false);
    }
  }

  function clearPendingImages() {
    pendingImages.forEach((image) => URL.revokeObjectURL(image.preview));
    setPendingImages([]);
  }

  function startNewProduct() {
    clearPendingImages();
    setActionError('');
    setEditing({
      name: '',
      category: 'Prendas',
      group: 'textil',
      price: formatPriceInput(0),
      description: '',
      image: '',
      images: [],
      active: true
    });
  }

  function startEditingProduct(product) {
    clearPendingImages();
    setActionError('');
    setEditing({
      ...product,
      group: getProductGroup(product),
      images: getProductImages(product),
      price: formatPriceInput(product.price)
    });
  }

  function selectProductType(event) {
    const product = products.find((item) => String(item.id) === event.target.value);
    if (product) startEditingProduct(product);
  }

  function addProductImages(event) {
    const files = Array.from(event.target.files || []);
    event.target.value = '';
    if (!files.length) return;

    const availableSlots = MAX_PRODUCT_IMAGES - editing.images.length - pendingImages.length;
    if (files.length > availableSlots) {
      setActionError(`Podés agregar ${Math.max(availableSlots, 0)} foto${availableSlots === 1 ? '' : 's'} más. El máximo es ${MAX_PRODUCT_IMAGES} por producto.`);
      return;
    }

    const unsupported = files.find((file) =>
      !getProductImageContentType(file) ||
      file.size === 0 ||
      file.size > MAX_PRODUCT_IMAGE_SIZE
    );
    if (unsupported) {
      setActionError(unsupported.size === 0
        ? `"${unsupported.name}" está vacía.`
        : unsupported.size > MAX_PRODUCT_IMAGE_SIZE
        ? `"${unsupported.name}" supera el límite de 8 MB.`
        : `"${unsupported.name}" no es compatible. Usá JPG, PNG, WebP o HEIC.`);
      return;
    }

    setActionError('');
    setPendingImages((current) => [
      ...current,
      ...files.map((file) => ({ file, preview: URL.createObjectURL(file) }))
    ]);
  }

  function removePendingImage(index) {
    setPendingImages((current) => {
      const removed = current[index];
      URL.revokeObjectURL(removed.preview);
      return current.filter((_, itemIndex) => itemIndex !== index);
    });
  }

  function cancelProductEdit() {
    setEditing(null);
    clearPendingImages();
    setActionError('');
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

  async function removeProduct(product) {
    if (!window.confirm(
      `¿Eliminar "${product.name}" definitivamente? Los pedidos anteriores conservarán la descripción y el precio del producto.`
    )) return;
    setActionError('');

    try {
      const warning = await onDeleteProduct(product);
      if (warning) setActionError(warning);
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

  const existingTypes = editing && !editing.id
    ? products
        .filter((product) => getProductGroup(product) === editing.group)
        .filter((product, index, matches) =>
          matches.findIndex((match) =>
            match.name.trim().toLowerCase() === product.name.trim().toLowerCase()
          ) === index
        )
    : [];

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
                  onClick={startNewProduct}
                >
                  <Plus size={17} /> Nuevo
                </button>
              </div>

              {editing && (
                <form ref={editFormRef} className="editForm" onSubmit={saveProduct}>
                  <div className="editGrid">
                    <label className="adminField">
                      <span>Sección del catálogo</span>
                      <select
                        value={editing.group}
                        onChange={(event) => {
                          const group = event.target.value;
                          setEditing((current) => ({
                            ...current,
                            group,
                            category: current.id ? current.category : getDefaultCategory(group)
                          }));
                        }}
                      >
                        {PRODUCT_GROUP_OPTIONS.map((option) => (
                          <option key={option.value} value={option.value}>{option.label}</option>
                        ))}
                      </select>
                    </label>
                    {!editing.id && (
                      <label className="adminField">
                        <span>Tipo de producto</span>
                        <select value="new" onChange={selectProductType}>
                          <option value="new">Crear un tipo nuevo</option>
                          {existingTypes.map((product) => (
                            <option key={product.id} value={product.id}>
                              {product.name}{product.active ? '' : ' · Oculto'}
                            </option>
                          ))}
                        </select>
                        <small>Si ya existe, elegilo para sumar fotos a su tarjeta.</small>
                      </label>
                    )}
                    <input
                      placeholder="Tipo o nombre del producto"
                      value={editing.name}
                      onChange={(event) => setEditing({ ...editing, name: event.target.value })}
                      required
                    />
                    <input
                      placeholder="Categoría (ej: Prendas)"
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
                  </div>
                  <small className="priceHint">
                    Formato argentino: punto para miles y coma para decimales. Ej: 23.000 o 23.000,50
                  </small>
                  <div className="imageManager">
                    <div className="imageManagerHeading">
                      <div>
                        <strong>Fotos del producto</strong>
                        <small>Elegí imágenes de Fotos o Archivos. Podés cargar hasta 10.</small>
                      </div>
                      <span>{editing.images.length + pendingImages.length}/{MAX_PRODUCT_IMAGES}</span>
                    </div>
                    <label className={`imagePicker${savingProduct || editing.images.length + pendingImages.length >= MAX_PRODUCT_IMAGES ? ' disabled' : ''}`}>
                      <ImagePlus size={18} />
                      <span>Elegir fotos</span>
                      <input
                        type="file"
                        accept="image/*"
                        multiple
                        onChange={addProductImages}
                        disabled={savingProduct || editing.images.length + pendingImages.length >= MAX_PRODUCT_IMAGES}
                      />
                    </label>
                    {(editing.images.length > 0 || pendingImages.length > 0) && (
                      <div className="imagePreviews">
                        {editing.images.map((image, index) => (
                          <div className="imagePreview" key={`${image}-${index}`}>
                            <img src={resolveProductImage(image)} alt={`Foto ${index + 1} del producto`} />
                            <button
                              type="button"
                              className="danger"
                              aria-label={`Quitar foto ${index + 1}`}
                              onClick={() => setEditing((current) => ({
                                ...current,
                                images: current.images.filter((_, itemIndex) => itemIndex !== index)
                              }))}
                              disabled={savingProduct}
                            >
                              <X size={15} />
                            </button>
                          </div>
                        ))}
                        {pendingImages.map((image, index) => (
                          <div className="imagePreview" key={image.preview}>
                            <img src={image.preview} alt={`Foto nueva ${index + 1}`} />
                            <button
                              type="button"
                              className="danger"
                              aria-label={`Quitar foto nueva ${index + 1}`}
                              onClick={() => removePendingImage(index)}
                              disabled={savingProduct}
                            >
                              <X size={15} />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                    <small className="imageHint">JPG, PNG, WebP o HEIC · máximo 8 MB cada foto</small>
                  </div>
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
                  <div className="formActions">
                    <button className="primary" disabled={savingProduct}>
                      {savingProduct ? 'Guardando fotos…' : 'Guardar'}
                    </button>
                    <button type="button" className="outline" disabled={savingProduct} onClick={cancelProductEdit}>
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
                      <button type="button" className="outline" onClick={() => startEditingProduct(product)}>
                        Editar
                      </button>
                      {product.active && (
                        <button
                          type="button"
                          className="outline adminProductAction"
                          aria-label={`Ocultar ${product.name}`}
                          title="Ocultar del catálogo"
                          onClick={() => hideProduct(product)}
                        >
                          <EyeOff size={16} />
                        </button>
                      )}
                      <button
                        type="button"
                        className="danger adminProductAction"
                        aria-label={`Eliminar ${product.name}`}
                        title="Eliminar definitivamente"
                        onClick={() => removeProduct(product)}
                      >
                        <Trash2 size={16} />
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
