import React, { useState, useEffect, useCallback } from 'react';
import { Gift, ShieldCheck, MessageCircle, Headphones } from 'lucide-react';
import { apiService } from '../services/api';
import ProductCard from '../components/ProductCard';

function RobuxCoinIcon({ size = 20 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true">
      <polygon
        points="16,2 28,9 28,23 16,30 4,23 4,9"
        fill="#FBBF24"
        stroke="#FEF08A"
        strokeWidth="2"
      />
      <polygon
        points="16,6.5 24,11 24,21 16,25.5 8,21 8,11"
        fill="#D97706"
        stroke="#FDE68A"
        strokeWidth="1.2"
      />
      <rect x="13" y="13" width="6" height="6" rx="1" fill="#FEF08A" />
    </svg>
  );
}

function PlayStationIcon({ size = 20 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true">
      <path
        d="M12.6 5.5v19.8l4.1 1.4V10.6c0-.8.3-1.2.9-1 .6.2.8.8.8 1.5v6.2c2.8 1.3 5 .1 5-3.4 0-3.3-1.3-5-4.7-6.2L12.6 5.5z"
        fill="currentColor"
      />
      <path
        d="M11.1 21.1l-6.4 2.2c-1.7.6-2 1.8-.3 2.4 1.6.6 3.7.4 5.4-.2l1.3-.5v-3.9z"
        fill="currentColor"
        opacity="0.92"
      />
      <path
        d="M27.3 21.3c-1.8-.6-4.2-.6-6.2.1l-2.9 1v3.6l4.6-1.6c1-.3 2-.2 2.4.1.4.3 0 .8-1 1.1l-6 2.1v2.8l8.8-3.1c2.4-.9 2.9-2.2.3-3.1z"
        fill="currentColor"
        opacity="0.92"
      />
    </svg>
  );
}

export default function CatalogPage({ activeCategory, onSelectCategory }) {
  const [usdtRate, setUsdtRate] = useState(() => {
    const cached = localStorage.getItem('cached_usdt_rate');
    return cached ? parseFloat(cached) : 792;
  });
  const [catalogActive, setCatalogActive] = useState(true);
  const [allProducts, setAllProducts] = useState([]);
  const [bannerNotice, setBannerNotice] = useState('Gift Cards digitales con código canjeable. Paga directo desde el carrito por Pago Móvil.');

  const [localCatalog, setLocalCatalog] = useState('Roblox');
  const selectedCatalog =
    activeCategory === 'PlayStation' || activeCategory === 'Roblox'
      ? activeCategory
      : localCatalog;

  const handleSelectTab = (tab) => {
    setLocalCatalog(tab);
    if (onSelectCategory) {
      onSelectCategory(tab);
    }
  };

  const fetchCatalogAndSettings = useCallback(() => {
    apiService.getSettings()
      .then(settingsRes => {
        if (settingsRes.success && settingsRes.settings) {
          const s = settingsRes.settings;
          if (s.usdtRate !== undefined) {
            const r = parseFloat(s.usdtRate);
            if (!isNaN(r) && r > 0) {
              setUsdtRate(prev => (prev !== r ? r : prev));
              localStorage.setItem('cached_usdt_rate', String(r));
            }
          }
          if (typeof s.giftCardsCatalogActive === 'boolean') {
            setCatalogActive(s.giftCardsCatalogActive);
          }
          if (s.bannerNotice) {
            setBannerNotice(s.bannerNotice);
          }
        }
      })
      .catch(err => console.error('Error fetching settings:', err));

    apiService.getProducts()
      .then(prodRes => {
        if (prodRes.success && Array.isArray(prodRes.products)) {
          setAllProducts(prodRes.products);
        }
      })
      .catch(err => console.error('Error fetching catalog products:', err));
  }, []);

  useEffect(() => {
    fetchCatalogAndSettings();
    const interval = setInterval(fetchCatalogAndSettings, 60000);
    window.addEventListener('focus', fetchCatalogAndSettings);
    return () => {
      clearInterval(interval);
      window.removeEventListener('focus', fetchCatalogAndSettings);
    };
  }, [fetchCatalogAndSettings]);

  const robloxProducts = allProducts.filter(
    p => p.category && p.category.toLowerCase() !== 'playstation'
  );
  const playstationProducts = allProducts.filter(
    p => p.category && p.category.toLowerCase() === 'playstation'
  );

  const visibleProducts = selectedCatalog === 'PlayStation' ? playstationProducts : robloxProducts;
  const isPlayStation = selectedCatalog === 'PlayStation';

  return (
    <div style={{ paddingBottom: '4rem' }}>
      
      {/* HERO BANNER SECTION */}
      <section style={{
        position: 'relative',
        background: isPlayStation
          ? 'linear-gradient(180deg, rgba(0, 112, 209, 0.22) 0%, rgba(10, 18, 26, 0) 100%)'
          : 'linear-gradient(180deg, rgba(80, 118, 141, 0.22) 0%, rgba(10, 18, 26, 0) 100%)',
        padding: '2.1rem 0 1.5rem 0',
        borderBottom: '1px solid rgba(255, 255, 255, 0.05)',
        transition: 'background 0.3s ease'
      }}>
        <div className="container" style={{ textAlign: 'center', position: 'relative', zIndex: 2 }}>
          
          {/* Brand Icon Emblem */}
          <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '0.85rem' }}>
            <div style={{
              width: '74px',
              height: '74px',
              borderRadius: '50%',
              padding: '3px',
              background: isPlayStation
                ? 'linear-gradient(135deg, rgba(59, 130, 246, 0.65) 0%, rgba(0, 67, 156, 0.45) 100%)'
                : 'linear-gradient(135deg, rgba(56, 189, 248, 0.5) 0%, rgba(80, 118, 141, 0.3) 100%)',
              boxShadow: isPlayStation
                ? '0 0 28px rgba(37, 99, 235, 0.45)'
                : '0 0 26px rgba(56, 189, 248, 0.35)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}>
              <img 
                src="/logo.png" 
                alt="ROBUX SHOP" 
                style={{
                  width: '100%',
                  height: '100%',
                  borderRadius: '50%',
                  objectFit: 'contain'
                }}
              />
            </div>
          </div>

          <h1 style={{
            fontSize: 'clamp(1.65rem, 4.2vw, 2.65rem)',
            fontWeight: 900,
            lineHeight: 1.15,
            color: '#FFF',
            marginBottom: '0.55rem'
          }}>
            Gift Cards <span style={{ color: 'var(--primary)' }}>Robux</span> &{' '}
            <span style={{ color: '#60A5FA' }}>PlayStation</span>
          </h1>

          <p style={{
            fontSize: '0.94rem',
            color: 'var(--text-muted)',
            maxWidth: '580px',
            margin: '0 auto 0.85rem auto',
            lineHeight: 1.5
          }}>
            {bannerNotice}
          </p>

          <div style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.45rem',
            background: 'rgba(15, 23, 42, 0.78)',
            border: '1px solid rgba(56, 189, 248, 0.3)',
            borderRadius: '999px',
            padding: '0.32rem 0.9rem',
            fontSize: '0.78rem',
            fontWeight: 700,
            color: '#E2F1FA',
            flexWrap: 'wrap',
            justifyContent: 'center'
          }}>
            <ShieldCheck size={14} color="var(--primary)" />
            <span>Pago Móvil y Transferencia Bancaria • Tasa BCV • Código Gift Card Digital</span>
          </div>

          <div style={{ marginTop: '0.9rem', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.55rem' }}>
            <a
              href="https://wa.me/584128952564?text=Hola%2C%20necesito%20soporte%20en%20ROBUX%20SHOP"
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-sm"
              style={{
                background: 'linear-gradient(135deg, #38BDF8 0%, #2563EB 100%)',
                color: '#FFF',
                fontWeight: 800,
                borderRadius: '999px',
                padding: '0.52rem 1.25rem',
                boxShadow: '0 4px 18px rgba(56, 189, 248, 0.35)',
                fontSize: '0.84rem',
                minWidth: '195px'
              }}
            >
              <Headphones size={16} />
              Soporte
            </a>

            <a
              href="https://whatsapp.com/channel/0029VbESOem0QeagTZFDty1o"
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-sm"
              style={{
                background: 'linear-gradient(135deg, #25D366 0%, #128C7E 100%)',
                color: '#FFF',
                fontWeight: 800,
                borderRadius: '999px',
                padding: '0.52rem 1.25rem',
                boxShadow: '0 4px 18px rgba(37, 211, 102, 0.38)',
                fontSize: '0.84rem',
                minWidth: '195px'
              }}
            >
              <MessageCircle size={16} />
              Canal de WhatsApp
            </a>
          </div>

        </div>
      </section>

      {/* SPLIT CATALOG SWITCHER & 2-COLUMN COMPACT GRID */}
      <section className="container" style={{ marginTop: '1.5rem' }}>
        <div style={{ maxWidth: '760px', margin: '0 auto' }}>

          {/* TWO TOP BUTTONS: ROBLOX & PLAYSTATION */}
          <div className="catalog-switcher" role="tablist" aria-label="Seleccionar catálogo">
            <button
              type="button"
              role="tab"
              aria-selected={selectedCatalog === 'Roblox'}
              onClick={() => handleSelectTab('Roblox')}
              className={`catalog-tab-btn ${selectedCatalog === 'Roblox' ? 'catalog-tab-roblox-active' : ''}`}
            >
              <RobuxCoinIcon size={22} />
              <span className="catalog-tab-label">
                <span>Catálogo Roblox</span>
                <small>{robloxProducts.length} Gift Cards</small>
              </span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={selectedCatalog === 'PlayStation'}
              onClick={() => handleSelectTab('PlayStation')}
              className={`catalog-tab-btn ${selectedCatalog === 'PlayStation' ? 'catalog-tab-ps-active' : ''}`}
            >
              <span className="catalog-ps-badge-icon">
                <PlayStationIcon size={20} />
              </span>
              <span className="catalog-tab-label">
                <span>Catálogo PlayStation</span>
                <small>{playstationProducts.length} Gift Cards</small>
              </span>
            </button>
          </div>

          {catalogActive && visibleProducts.length > 0 ? (
            <>
              {/* Active Catalog Header */}
              <div style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: '0.6rem',
                marginBottom: '1rem',
                padding: '0.75rem 1rem',
                borderRadius: '14px',
                background: isPlayStation
                  ? 'linear-gradient(135deg, rgba(0, 67, 156, 0.28) 0%, rgba(15, 23, 42, 0.65) 100%)'
                  : 'linear-gradient(135deg, rgba(56, 189, 248, 0.14) 0%, rgba(15, 23, 42, 0.65) 100%)',
                border: isPlayStation
                  ? '1px solid rgba(59, 130, 246, 0.35)'
                  : '1px solid rgba(56, 189, 248, 0.28)'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                  <div style={{
                    width: '38px',
                    height: '38px',
                    borderRadius: '11px',
                    background: isPlayStation
                      ? 'linear-gradient(135deg, #00439C 0%, #0070D1 100%)'
                      : 'rgba(56, 189, 248, 0.15)',
                    border: isPlayStation
                      ? '1px solid rgba(96, 165, 250, 0.5)'
                      : '1px solid rgba(56, 189, 248, 0.35)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: '#FFF',
                    flexShrink: 0
                  }}>
                    {isPlayStation ? <PlayStationIcon size={20} /> : <RobuxCoinIcon size={22} />}
                  </div>
                  <div>
                    <h2 style={{ fontSize: '1.18rem', fontWeight: 800, color: '#FFF', margin: 0 }}>
                      {isPlayStation ? 'Gift Cards PlayStation' : 'Gift Cards Robux'}
                    </h2>
                    <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', margin: 0 }}>
                      Recibe tu factura digital y tu código canjeable al verificar el Pago Móvil
                    </p>
                  </div>
                </div>

                <span style={{
                  fontSize: '0.72rem',
                  fontWeight: 700,
                  color: isPlayStation ? '#93C5FD' : 'var(--primary)',
                  background: isPlayStation ? 'rgba(37, 99, 235, 0.2)' : 'rgba(56, 189, 248, 0.12)',
                  border: isPlayStation ? '1px solid rgba(96, 165, 250, 0.35)' : '1px solid rgba(56, 189, 248, 0.3)',
                  padding: '0.25rem 0.65rem',
                  borderRadius: '999px'
                }}>
                  Pago Móvil • Tasa BCV
                </span>
              </div>

              {/* 2-COLUMN COMPACT CATALOG GRID */}
              <div className="catalog-two-col-grid">
                {visibleProducts.map(item => (
                  <ProductCard
                    key={item.id}
                    product={item}
                    usdtRate={usdtRate}
                  />
                ))}
              </div>
            </>
          ) : (
            <div className="glass-card" style={{ textAlign: 'center', padding: '2.5rem 1.25rem', color: 'var(--text-muted)' }}>
              <Gift size={38} color="var(--primary)" style={{ marginBottom: '0.75rem', opacity: 0.75 }} />
              <h3 style={{ color: '#FFF', marginBottom: '0.35rem' }}>Catálogo en actualización</h3>
              <p style={{ fontSize: '0.86rem', margin: 0 }}>
                Muy pronto habrá nuevas Gift Cards de {selectedCatalog} disponibles.
              </p>
            </div>
          )}

        </div>
      </section>

    </div>
  );
}
