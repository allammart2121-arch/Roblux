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

function PlayStationLogoSvg({ size = 32 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true">
      <circle cx="16" cy="16" r="15" fill="url(#psCircleGrad)" stroke="rgba(147, 197, 253, 0.75)" strokeWidth="1.5" />
      <path
        d="M12.9 7.2v16.4l3.5 1.2V11.5c0-.6.3-1 .8-.8.5.2.7.6.7 1.2v5.2c2.3 1.1 4.2.1 4.2-2.8 0-2.7-1.1-4.1-3.9-5.1l-5.3-2z"
        fill="#FFFFFF"
      />
      <path
        d="M11.6 20.1l-5.2 1.8c-1.4.5-1.6 1.4-.3 1.9 1.3.5 3 .3 4.4-.2l1.1-.4v-3.1z"
        fill="#FFFFFF"
        opacity="0.95"
      />
      <path
        d="M25 20.3c-1.5-.5-3.4-.5-5 .1l-2.4.8v2.9l3.8-1.3c.8-.3 1.6-.2 2 .1.3.2 0 .6-.8.9l-5 1.7v2.3l7.2-2.5c2-.7 2.4-1.8.2-2.5z"
        fill="#FFFFFF"
        opacity="0.95"
      />
      <defs>
        <linearGradient id="psCircleGrad" x1="2" y1="2" x2="30" y2="30" gradientUnits="userSpaceOnUse">
          <stop stopColor="#2563EB" />
          <stop offset="1" stopColor="#003087" />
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
  const isPlayStation = product.category && product.category.toLowerCase() === 'playstation';
  const rawBs = getProductPriceBs(product, usdtRate);
  const priceFormatted = formatBs(rawBs);

  const hasCustomImage = product.imageUrl && !product.imageUrl.includes('unsplash');
  const robuxQty = parseInt(product.robuxAmount, 10) || 0;
  const usdVal = parseFloat(product.usdValue) || 0;

  return (
    <div
      className={`glass-card catalog-compact-card ${isPlayStation ? 'catalog-card-ps' : 'catalog-card-rbx'}`}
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
        border: isPlayStation
          ? '1px solid rgba(59, 130, 246, 0.35)'
          : '1px solid rgba(56, 189, 248, 0.26)',
        background: isPlayStation
          ? 'linear-gradient(160deg, rgba(10, 29, 64, 0.94) 0%, rgba(8, 17, 34, 0.98) 100%)'
          : 'linear-gradient(160deg, rgba(16, 30, 46, 0.94) 0%, rgba(10, 18, 28, 0.98) 100%)'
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
          background: isPlayStation
            ? 'linear-gradient(135deg, #002366 0%, #0047AB 55%, #0070D1 100%)'
            : 'linear-gradient(135deg, #0D1F33 0%, #1B3B54 58%, #0C1A28 100%)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          borderBottom: isPlayStation
            ? '1px solid rgba(96, 165, 250, 0.25)'
            : '1px solid rgba(56, 189, 248, 0.18)'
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
        ) : isPlayStation ? (
          <div className="catalog-card-artwork">
            <PlayStationLogoSvg size={32} />
            <div style={{ textAlign: 'left', minWidth: 0 }}>
              <div className="catalog-card-amount" style={{ color: '#FFF' }}>
                {usdVal > 0 ? `Tarjeta ${usdVal}` : product.title}
              </div>
              <div className="catalog-card-subtag" style={{ color: '#BFDBFE' }}>
                GIFT CARD PLAYSTATION
              </div>
            </div>
          </div>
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
            className={`catalog-add-btn ${isOutOfStock ? 'is-disabled' : isPlayStation ? 'is-ps' : 'is-rbx'}`}
          >
            <ShoppingCart size={13} />
            <span>{isOutOfStock ? 'Agotada' : 'Añadir'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
