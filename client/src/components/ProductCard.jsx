import React from 'react';
import { ShoppingCart, Clock, Gift } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';

export default function ProductCard({ product, usdtRate = 792 }) {
  const { addToCart } = useCart();
  const { showToast } = useAuth();

  const handleAddToCart = () => {
    if (product.stock <= 0) {
      showToast('Producto agotado por el momento.', 'error');
      return;
    }
    addToCart(product);
    showToast(`¡"${product.title}" añadido al carrito!`);
  };

  const isOutOfStock = product.stock <= 0;
  const rateNum = parseFloat(usdtRate) || 792;
  const priceInBs = (product.price * rateNum).toLocaleString('es-VE', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
  const hasCustomImage = product.imageUrl && !product.imageUrl.includes('unsplash');
  const robuxQty = parseInt(product.robuxAmount, 10) || 0;

  return (
    <div
      className="glass-card product-card-hover"
      style={{
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        overflow: 'hidden',
        position: 'relative',
        opacity: isOutOfStock ? 0.75 : 1,
        border: '1px solid rgba(56, 189, 248, 0.2)',
        background: 'linear-gradient(155deg, rgba(16, 28, 42, 0.92) 0%, rgba(10, 18, 26, 0.96) 100%)'
      }}
    >
      {/* Badge Ribbon */}
      {product.badge && (
        <div className="product-card-badge" style={{ position: 'absolute', top: '10px', left: '10px', zIndex: 10 }}>
          <span className="badge badge-primary" style={{ boxShadow: '0 2px 10px rgba(0,0,0,0.5)', fontSize: '0.7rem' }}>
            {product.badge}
          </span>
        </div>
      )}

      {/* Visual Header: Custom Image or Built-in Gift Card Design */}
      <div
        className="product-card-img"
        style={{
          width: '100%',
          height: '165px',
          position: 'relative',
          overflow: 'hidden',
          background: 'linear-gradient(135deg, #0D1B2A 0%, #1B3A4B 55%, #0A121A 100%)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '0.75rem',
          borderBottom: '1px solid rgba(56, 189, 248, 0.15)'
        }}
      >
        {hasCustomImage ? (
          <img
            src={product.imageUrl}
            alt={product.title}
            style={{
              maxWidth: '100%',
              maxHeight: '100%',
              objectFit: 'contain',
              transition: 'transform 0.3s ease',
              borderRadius: '8px'
            }}
            className="product-image"
          />
        ) : (
          /* Built-in Roblox Gift Card Card Artwork */
          <div style={{
            width: '100%',
            maxWidth: '215px',
            height: '125px',
            borderRadius: '14px',
            background: 'linear-gradient(135deg, rgba(56, 189, 248, 0.22) 0%, rgba(30, 58, 95, 0.7) 50%, rgba(15, 23, 42, 0.95) 100%)',
            border: '1px solid rgba(56, 189, 248, 0.45)',
            boxShadow: '0 8px 24px rgba(0, 0, 0, 0.45), inset 0 1px 0 rgba(255, 255, 255, 0.15)',
            padding: '0.75rem 0.9rem',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            position: 'relative'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{
                fontSize: '0.62rem',
                fontWeight: 800,
                letterSpacing: '0.1em',
                color: '#9BB8CD',
                textTransform: 'uppercase'
              }}>
                ROBLOX GIFT CARD
              </span>
              <img
                src="/logo.png"
                alt="ROBUX SHOP"
                style={{ width: '24px', height: '24px', borderRadius: '50%', objectFit: 'contain' }}
              />
            </div>

            <div style={{ textAlign: 'center', margin: '0.15rem 0' }}>
              <div style={{
                fontSize: '1.65rem',
                fontWeight: 900,
                color: '#FFF',
                letterSpacing: '-0.02em',
                textShadow: '0 2px 12px rgba(56, 189, 248, 0.5)'
              }}>
                {robuxQty > 0 ? `${robuxQty.toLocaleString()} R$` : 'GIFT CARD'}
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '0.62rem', color: 'var(--primary)', fontWeight: 700 }}>
                ROBUX SHOP OFICIAL
              </span>
              <Gift size={14} color="var(--accent-gold)" />
            </div>
          </div>
        )}

        <div
          className="product-card-delivery"
          style={{
            position: 'absolute',
            bottom: '6px',
            left: '8px',
            display: 'flex',
            alignItems: 'center',
            gap: '0.3rem',
            fontSize: '0.68rem',
            color: 'var(--text-muted)',
            background: 'rgba(7, 9, 19, 0.8)',
            padding: '0.15rem 0.45rem',
            borderRadius: '10px',
            border: '1px solid rgba(255, 255, 255, 0.08)'
          }}
        >
          <Clock size={11} color="var(--primary)" />
          <span>{product.deliveryTime || '1-5 min'}</span>
        </div>
      </div>

      {/* Product Content Body */}
      <div className="product-card-body" style={{ padding: '0.9rem', display: 'flex', flexDirection: 'column', flexGrow: 1 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.25rem' }}>
          <span style={{ fontSize: '0.68rem', color: 'var(--primary)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
            {product.category}
          </span>
          {robuxQty > 0 && (
            <span style={{
              fontSize: '0.72rem',
              fontWeight: 800,
              color: 'var(--accent-gold)',
              background: 'rgba(251, 191, 36, 0.12)',
              padding: '0.1rem 0.45rem',
              borderRadius: '10px',
              border: '1px solid rgba(251, 191, 36, 0.25)'
            }}>
              {robuxQty.toLocaleString()} R$
            </span>
          )}
        </div>

        <h3 className="product-card-title" style={{ fontSize: '0.98rem', fontWeight: 800, color: '#FFF', marginBottom: '0.35rem', lineHeight: 1.25 }}>
          {product.title}
        </h3>

        {product.description && (
          <p style={{ fontSize: '0.76rem', color: 'var(--text-muted)', marginBottom: '0.75rem', lineHeight: 1.4 }}>
            {product.description}
          </p>
        )}

        {/* PRICE DISPLAY EXCLUSIVELY IN BS */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginTop: 'auto',
          paddingTop: '0.65rem',
          borderTop: '1px solid rgba(255, 255, 255, 0.08)'
        }}>
          <div>
            <div style={{ fontSize: '0.62rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Precio</div>
            <div className="product-card-price" style={{ fontSize: '1.15rem', fontWeight: 800, color: 'var(--accent-gold)' }}>
              Bs. {priceInBs}
            </div>
          </div>

          <button
            onClick={handleAddToCart}
            disabled={isOutOfStock}
            className={`btn btn-sm ${isOutOfStock ? 'btn-outline' : 'btn-primary'}`}
            style={{ borderRadius: '20px', padding: '0.4rem 0.85rem', fontSize: '0.78rem' }}
          >
            <ShoppingCart size={14} />
            {isOutOfStock ? 'Agotado' : 'Añadir'}
          </button>
        </div>
      </div>
    </div>
  );
}
