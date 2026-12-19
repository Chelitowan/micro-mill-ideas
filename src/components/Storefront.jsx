import { useEffect, useRef, useState } from 'react';
import { ShoppingBag, Search, Plus, Minus, MessageCircle, ImagePlus, ChevronLeft, ChevronRight } from 'lucide-react';
import { getProductImages, resolveProductImage } from '../data/products';
import { groupProducts } from '../data/productGroups';
import { formatMoney } from '../utils/format';
import { buildWhatsappUrl } from '../utils/whatsapp';

function ProductCard({ product, quantity, productIndex, onAddToCart, onChangeQuantity }) {
  const [imageIndex, setImageIndex] = useState(0);
  const touchStartX = useRef(null);
  const images = getProductImages(product);

  useEffect(() => {
    setImageIndex((current) => Math.min(current, Math.max(images.length - 1, 0)));
  }, [images.length]);

  function showPreviousImage() {
    setImageIndex((current) => (current - 1 + images.length) % images.length);
  }

  function showNextImage() {
    setImageIndex((current) => (current + 1) % images.length);
  }

  function handleTouchStart(event) {
    touchStartX.current = event.changedTouches[0].clientX;
  }

  function handleTouchEnd(event) {
    if (touchStartX.current === null) return;
    const distance = event.changedTouches[0].clientX - touchStartX.current;
    touchStartX.current = null;
    if (Math.abs(distance) < 45 || images.length < 2) return;
    if (distance > 0) showPreviousImage();
    else showNextImage();
  }

  return (
    <article
      className="product"
      style={{ '--product-index': productIndex }}
    >
      <div
        className="productImage"
        role="group"
        aria-label={`Fotos de ${product.name}`}
        aria-roledescription="carrusel"
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        {images.length ? (
          <div className="productSlides" style={{ transform: `translateX(-${imageIndex * 100}%)` }}>
            {images.map((image, index) => (
              <div className="productSlide" key={`${image}-${index}`} aria-hidden={index !== imageIndex}>
                <img
                  src={resolveProductImage(image)}
                  alt={`${product.name}${images.length > 1 ? `, foto ${index + 1} de ${images.length}` : ''}`}
                  loading="lazy"
                />
              </div>
            ))}
          </div>
        ) : (
          <div className="placeholder">
            <ImagePlus size={30} />
            <span>M.I.L.L. Ideas</span>
          </div>
        )}
        {images.length > 1 && (
          <>
            <button
              type="button"
              className="productImageNav previous"
              aria-label={`Foto anterior de ${product.name}`}
              onClick={showPreviousImage}
            >
              <ChevronLeft size={20} />
            </button>
            <button
              type="button"
              className="productImageNav next"
              aria-label={`Foto siguiente de ${product.name}`}
              onClick={showNextImage}
            >
              <ChevronRight size={20} />
            </button>
            <span className="productImageCount" aria-live="polite">
              {imageIndex + 1}/{images.length}
            </span>
            <div className="productImageDots" aria-hidden="true">
              {images.map((image, index) => (
                <span
                  className={index === imageIndex ? 'selected' : ''}
                  key={`${image}-dot-${index}`}
                />
              ))}
            </div>
          </>
        )}
        <span className="tag">PERSONALIZABLE</span>
      </div>
      <div className="productInfo">
        <span className="category">{product.category}</span>
        <h3>{product.name}</h3>
        <p>{product.description}</p>
        <div className="productBottom">
          <strong>{product.price ? formatMoney(product.price) : 'Consultar precio'}</strong>
          {quantity > 0 ? (
            <div className="qty productQty" role="group" aria-label={`Cantidad de ${product.name}`}>
              <button
                type="button"
                onClick={() => onChangeQuantity(product.id, -1)}
                aria-label={`Restar una unidad de ${product.name}`}
              >
                <Minus size={16} />
              </button>
              <span aria-live="polite" aria-atomic="true">{quantity}</span>
              <button
                type="button"
                onClick={() => onAddToCart(product)}
                aria-label={`Agregar otra unidad de ${product.name}`}
              >
                <Plus size={16} />
              </button>
            </div>
          ) : (
            <button
              className="add"
              onClick={() => onAddToCart(product)}
              aria-label={`Agregar ${product.name}`}
            >
              <Plus size={19} />
            </button>
          )}
        </div>
      </div>
    </article>
  );
}

export function Storefront({
  visibleProducts,
  productsLoading,
  productsError,
  canSubmitOrder,
  search,
  onSearchChange,
  cart,
  setCart,
  customer,
  setCustomer,
  total,
  onAddToCart,
  onCreateOrder
}) {
  const [orderError, setOrderError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [whatsappLink, setWhatsappLink] = useState('');
  const groups = productsLoading || productsError || !visibleProducts.length
    ? []
    : groupProducts(visibleProducts);

  function changeQuantity(id, delta) {
    setCart((current) =>
      current
        .map((item) => item.id === id ? { ...item, qty: item.qty + delta } : item)
        .filter((item) => item.qty > 0)
    );
  }

  async function submitOrder(event) {
    event.preventDefault();
    if (!cart.length) {
      alert('Agregá al menos un producto.');
      return;
    }
    if (!canSubmitOrder) {
      setOrderError('Los pedidos todavía no están habilitados. Intentalo más tarde.');
      return;
    }

    setOrderError('');
    setWhatsappLink('');
    setIsSubmitting(true);
    let whatsappWindow = null;
    let popupError = '';
    try {
      whatsappWindow = window.open('about:blank', '_blank');
    } catch (error) {
      popupError = error instanceof Error ? error.message : 'No se pudo abrir WhatsApp.';
    }

    try {
      const orderId = await onCreateOrder({
        customer,
        items: cart.map((item) => ({ id: item.id, qty: item.qty }))
      });
      const url = buildWhatsappUrl(orderId, cart, customer.notes);

      setCart([]);
      setCustomer({ name: '', phone: '', notes: '' });
      if (whatsappWindow) {
        try {
          whatsappWindow.opener = null;
          whatsappWindow.location.href = url;
        } catch (error) {
          whatsappWindow.close();
          setWhatsappLink(url);
          setOrderError(error instanceof Error
            ? `Pedido registrado, pero no se pudo abrir WhatsApp: ${error.message}`
            : 'Pedido registrado, pero no se pudo abrir WhatsApp.');
        }
      } else {
        setWhatsappLink(url);
        if (popupError) {
          setOrderError(`Pedido registrado, pero no se pudo abrir WhatsApp: ${popupError}`);
        }
      }
    } catch (error) {
      if (whatsappWindow) whatsappWindow.close();
      setOrderError(error instanceof Error
        ? error.message
        : 'No se pudo registrar el pedido.');
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main>
      <section className="hero">
        <div className="heroCopy">
          <div className="eyebrow">DTF · SUBLIMACIÓN · PERSONALIZACIÓN</div>
          <h1>Tu estilo,<br /><em>lo hacemos<br /><span className="heroHighlight">REAL.</span></em></h1>
          <p>Elegí tu producto, contanos qué imaginás y lo hacemos realidad.</p>
          <a className="primary" href="#catalogo">
            Ver catálogo <ShoppingBag size={17} />
          </a>
        </div>
        <div className="heroStamp" aria-hidden="true">
          <span className="heroStampText">M.I.L.L.</span>
          <span className="heroStampRule" />
          <span className="heroStampIdeas">IDEAS</span>
          <span className="heroStampCaption">IMPRESO CON TU IDEA</span>
        </div>
      </section>

      <section id="catalogo" className="catalog">
        <div className="sectionHead">
          <div>
            <span className="eyebrow">HECHO A TU MANERA</span>
            <h2>Catálogo</h2>
          </div>
          <label className="search">
            <Search size={17} />
            <input
              placeholder="Buscar producto..."
              value={search}
              onChange={(event) => onSearchChange(event.target.value)}
            />
          </label>
        </div>

        <div className="catalogGroups">
          {productsLoading ? (
            <p className="empty" role="status">Cargando catálogo…</p>
          ) : productsError ? (
            <p className="formError" role="alert">{productsError}</p>
          ) : groups.length ? groups.map((group, groupIndex) => {
            const offset = groups
              .slice(0, groupIndex)
              .reduce((count, item) => count + item.products.length, 0);

            return (
              <section className="productGroup" key={group.key} aria-labelledby={`group-${group.key}`}>
                <div className="groupHead">
                  <h3 id={`group-${group.key}`}>{group.label}</h3>
                  <span>{group.products.length} {group.products.length === 1 ? 'producto' : 'productos'}</span>
                </div>
                <div className="products">
                  {group.products.map((product, index) => (
                    <ProductCard
                      key={product.id}
                      product={product}
                      quantity={cart.find((item) => item.id === product.id)?.qty ?? 0}
                      productIndex={offset + index}
                      onAddToCart={onAddToCart}
                      onChangeQuantity={changeQuantity}
                    />
                  ))}
                </div>
              </section>
            );
          }) : (
            <p className="empty">No encontramos productos para esa búsqueda.</p>
          )}
        </div>
      </section>

      <section className="order">
        <div>
          <span className="eyebrow">¿YA TENÉS TU IDEA?</span>
          <h2>Armá tu pedido</h2>
          <p>Sumá productos y enviá la consulta por WhatsApp. Confirmamos precio, diseño y entrega personalmente.</p>
          <div className="steps">
            <span>01 <b>Elegí</b></span>
            <span>02 <b>Completá</b></span>
            <span>03 <b>Consultá</b></span>
          </div>
        </div>

        <form className="orderForm" onSubmit={submitOrder}>
          <div className="cartTitle">
            <h3><ShoppingBag size={18} /> Tu pedido</h3>
            <span>{cart.reduce((count, item) => count + item.qty, 0)} productos</span>
          </div>

          {cart.length ? cart.map((item) => (
            <div className="cartItem" key={item.id}>
              <div>
                <b>{item.name}</b>
                <small>{formatMoney(
                  visibleProducts.find((product) => product.id === item.id)?.price ?? item.price
                )} c/u</small>
              </div>
              <div className="qty">
                <button type="button" onClick={() => changeQuantity(item.id, -1)}>
                  <Minus size={14} />
                </button>
                {item.qty}
                <button type="button" onClick={() => changeQuantity(item.id, 1)}>
                  <Plus size={14} />
                </button>
              </div>
            </div>
          )) : (
            <p className="empty">Todavía no agregaste productos. Elegí alguno del catálogo.</p>
          )}

          <div className="total">
            <span>Total estimado</span>
            <strong>{formatMoney(total)}</strong>
          </div>
          <input
            required
            placeholder="Nombre y apellido"
            value={customer.name}
            maxLength={120}
            onChange={(event) => setCustomer({ ...customer, name: event.target.value })}
          />
          <input
            type="tel"
            required
            placeholder="WhatsApp / teléfono"
            value={customer.phone}
            maxLength={40}
            onChange={(event) => setCustomer({ ...customer, phone: event.target.value })}
          />
          <textarea
            placeholder="Talle, color y diseño. Ej: M, negro, logo centrado"
            value={customer.notes}
            maxLength={1200}
            onChange={(event) => setCustomer({ ...customer, notes: event.target.value })}
          />
          {orderError && <p className="formError" role="alert">{orderError}</p>}
          {whatsappLink && (
            <p className="orderSuccess" role="status">
              Pedido registrado. <a href={whatsappLink} target="_blank" rel="noopener noreferrer">Continuar en WhatsApp</a>
            </p>
          )}
          <button className="primary full" type="submit" disabled={!canSubmitOrder || isSubmitting}>
            {isSubmitting ? 'Registrando pedido…' : 'Enviar por WhatsApp'} <MessageCircle size={18} />
          </button>
          <small className="fine">
            Usaremos tus datos para gestionar el pedido.
            El pedido se confirma al coordinar los detalles.
          </small>
        </form>
      </section>
    </main>
  );
}
