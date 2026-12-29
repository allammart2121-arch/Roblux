import React from 'react';
import { ShoppingCart } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { formatBs, formatThousands, getProductPriceBs } from '../utils/formatBs';

function RobuxCoinSvg({ size = 34 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 36 36" fill="none" aria-hidden="true">
      <polygon
        points="18,2 32,10 32,26 18,34 4,26 4,10"
        fill="url(#rbxOuterGrad)"
        stroke="#FEF08A"
        strokeWidth="2"
      />
      <polygon
        points="18,7 27.5,12.5 27.5,23.5 18,29 8.5,23.5 8.5,12.5"
        fill="#B45309"
        stroke="#FDE68A"
        strokeWidth="1.4"
      />
      <rect x="14.5" y="14.5" width="7" height="7" rx="1.4" fill="#FEF08A" />
      <defs>
        <linearGradient id="rbxOuterGrad" x1="4" y1="2" x2="32" y2="34" gradientUnits="userSpaceOnUse">
          <stop stopColor="#FDE047" />
          <stop offset="1" stopColor="#D97706" />
        </linearGradient>
      </defs>
    </svg>
  );
}

export default function ProductCard({ product, usdtRate = 792 }) {
  const { addToCart } = useCart();
  const { showToast } = useAuth();

  const handleAddToCart = () => {
    if (product.stock <= 0) {
      showToast('Producto agotado por el momento.', 'error');
      return;
    }
    addToCart(product);
  };

  const isOutOfStock = product.stock <= 0;
  const rawBs = getProductPriceBs(product, usdtRate);
  const priceFormatted = formatBs(rawBs);

  const hasCustomImage = product.imageUrl && !product.imageUrl.includes('unsplash');
  const robuxQty = parseInt(product.robuxAmount, 10) || 0;

  return (
    <div
      className="glass-card catalog-compact-card catalog-card-rbx"
      data-product-id={product.id}
      data-price={rawBs}
      data-price-bs={rawBs}
      data-price-formatted={priceFormatted}
      data-robux={robuxQty || undefined}
      style={{
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        overflow: 'hidden',
        position: 'relative',
        opacity: isOutOfStock ? 0.72 : 1,
        borderRadius: '16px',
        border: '1px solid rgba(56, 189, 248, 0.26)',
        background: 'linear-gradient(160deg, rgba(16, 30, 46, 0.94) 0%, rgba(10, 18, 28, 0.98) 100%)'
      }}
    >
      {/* Badge Ribbon (AGOTADA overrides when out of stock) */}
      {isOutOfStock ? (
        <div className="product-card-badge" style={{ position: 'absolute', top: '7px', right: '7px', zIndex: 10 }}>
          <span style={{
            display: 'inline-block',
            background: 'linear-gradient(135deg, #EF4444 0%, #B91C1C 100%)',
            color: '#FFF',
            fontWeight: 900,
            fontSize: '0.62rem',
            padding: '0.18rem 0.55rem',
            borderRadius: '999px',
            boxShadow: '0 2px 10px rgba(239, 68, 68, 0.5)',
            letterSpacing: '0.04em',
            whiteSpace: 'nowrap'
          }}>
            AGOTADA
          </span>
        </div>
      ) : product.badge ? (
        <div className="product-card-badge" style={{ position: 'absolute', top: '7px', right: '7px', zIndex: 10 }}>
          <span style={{
            display: 'inline-block',
            background: 'linear-gradient(135deg, #FBBF24 0%, #F59E0B 100%)',
            color: '#0A121A',
            fontWeight: 900,
            fontSize: '0.62rem',
            padding: '0.16rem 0.5rem',
            borderRadius: '999px',
            boxShadow: '0 2px 10px rgba(251, 191, 36, 0.45)',
            letterSpacing: '0.02em',
            whiteSpace: 'nowrap'
          }}>
            {product.badge}
          </span>
        </div>
      ) : null}

      {/* Compact Visual Header */}
      <div
        className="catalog-card-visual"
        style={{
          width: '100%',
          position: 'relative',
          overflow: 'hidden',
          filter: isOutOfStock ? 'grayscale(0.75) brightness(0.75)' : 'none',
          background: 'linear-gradient(135deg, #0D1F33 0%, #1B3B54 58%, #0C1A28 100%)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          borderBottom: '1px solid rgba(56, 189, 248, 0.18)'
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
              borderRadius: '8px'
            }}
          />
        ) : (
          <div className="catalog-card-artwork">
            <RobuxCoinSvg size={32} />
            <div style={{ textAlign: 'left', minWidth: 0 }}>
              <div className="catalog-card-amount" style={{ color: '#FFF' }}>
                {robuxQty > 0 ? formatThousands(robuxQty) : product.title}
              </div>
              <div className="catalog-card-subtag" style={{ color: '#FDE68A' }}>
                GIFT CARD ROBUX
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Compact Body: Title + Exact Bs Price + Add Button */}
      <div className="catalog-card-body">
        <div className="catalog-card-title">{product.title}</div>

        <div className="catalog-card-footer">
          <div className="catalog-price-pill" data-price={rawBs}>
            <span className="catalog-price-value">{priceFormatted}</span>
          </div>

          <button
            type="button"
            onClick={handleAddToCart}
            disabled={isOutOfStock}
            data-price={rawBs}
            className={`catalog-add-btn ${isOutOfStock ? 'is-disabled' : 'is-rbx'}`}
          >
            <ShoppingCart size={13} />
            <span>{isOutOfStock ? 'Agotada' : 'Añadir'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
