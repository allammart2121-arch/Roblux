import React, { useState, useEffect, useCallback } from 'react';
import { Gift } from 'lucide-react';
import { apiService } from '../services/api';
import RobuxCalculator from '../components/RobuxCalculator';
import ProductCard from '../components/ProductCard';

export default function CatalogPage() {
  const [usdtRate, setUsdtRate] = useState(() => {
    const cached = localStorage.getItem('cached_usdt_rate');
    return cached ? parseFloat(cached) : 792;
  });
  const [robuxUnitPrice, setRobuxUnitPrice] = useState(() => {
    const cached = localStorage.getItem('cached_robux_unit_price');
    return cached ? parseFloat(cached) : 0.01;
  });
  const [robuxExtraFee, setRobuxExtraFee] = useState(() => {
    const cached = localStorage.getItem('cached_robux_extra_fee');
    return cached ? parseFloat(cached) : 0.60;
  });
  const [giftCardsCatalogActive, setGiftCardsCatalogActive] = useState(true);
  const [giftCards, setGiftCards] = useState([]);
  const [bannerNotice, setBannerNotice] = useState('¡Recargas de Robux activas las 24 horas!');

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
          if (s.robuxUnitPrice !== undefined) {
            const u = parseFloat(s.robuxUnitPrice);
            if (!isNaN(u) && u >= 0) {
              setRobuxUnitPrice(prev => (prev !== u ? u : prev));
              localStorage.setItem('cached_robux_unit_price', String(u));
            }
          }
          if (s.robuxExtraFee !== undefined) {
            const f = parseFloat(s.robuxExtraFee);
            if (!isNaN(f) && f >= 0) {
              setRobuxExtraFee(prev => (prev !== f ? f : prev));
              localStorage.setItem('cached_robux_extra_fee', String(f));
            }
          }
          if (typeof s.giftCardsCatalogActive === 'boolean') {
            setGiftCardsCatalogActive(s.giftCardsCatalogActive);
          }
          if (s.bannerNotice) {
            setBannerNotice(s.bannerNotice);
          }
        }
      })
      .catch(err => console.error('Error fetching settings:', err));

    apiService.getProducts({ category: 'Gift Card' })
      .then(prodRes => {
        if (prodRes.success && Array.isArray(prodRes.products)) {
          setGiftCards(prodRes.products);
        }
      })
      .catch(err => console.error('Error fetching gift cards:', err));
  }, []);

  useEffect(() => {
    fetchCatalogAndSettings();
    const interval = setInterval(fetchCatalogAndSettings, 15000);
    window.addEventListener('focus', fetchCatalogAndSettings);
    return () => {
      clearInterval(interval);
      window.removeEventListener('focus', fetchCatalogAndSettings);
    };
  }, [fetchCatalogAndSettings]);

  return (
    <div style={{ paddingBottom: '4rem' }}>
      
      {/* HERO BANNER SECTION */}
      <section style={{
        position: 'relative',
        background: 'linear-gradient(180deg, rgba(80, 118, 141, 0.2) 0%, rgba(10, 18, 26, 0) 100%)',
        padding: '3rem 0 2rem 0',
        borderBottom: '1px solid rgba(255, 255, 255, 0.05)'
      }}>
        <div className="container" style={{ textAlign: 'center', position: 'relative', zIndex: 2 }}>
          
          {/* Brand Icon Emblem */}
          <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '1.25rem' }}>
            <div style={{
              width: '96px',
              height: '96px',
              borderRadius: '50%',
              padding: '4px',
              background: 'linear-gradient(135deg, rgba(56, 189, 248, 0.5) 0%, rgba(80, 118, 141, 0.3) 100%)',
              boxShadow: '0 0 30px rgba(56, 189, 248, 0.35)',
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
            fontSize: 'clamp(2rem, 5vw, 3.2rem)',
            fontWeight: 900,
            lineHeight: 1.15,
            color: '#FFF',
            marginBottom: '1rem'
          }}>
            Recarga <span style={{ color: 'var(--primary)' }}>Robux</span> Oficiales <br />
            <span style={{ color: '#9BB8CD' }}>Acreditación Directa e Instantánea</span>
          </h1>

          <p style={{
            fontSize: '1.05rem',
            color: 'var(--text-muted)',
            maxWidth: '640px',
            margin: '0 auto',
            lineHeight: 1.6
          }}>
            {bannerNotice} Precios en Bolívares y entrega inmediata.
          </p>

        </div>
      </section>

      {/* ROBUX INTERACTIVE CALCULATOR */}
      <section className="container" style={{ marginTop: '2.5rem' }}>
        <RobuxCalculator
          usdtRate={usdtRate}
          robuxUnitPrice={robuxUnitPrice}
          robuxExtraFee={robuxExtraFee}
        />
      </section>

      {/* GIFT CARDS ROBLOX CATALOG */}
      {giftCardsCatalogActive && giftCards.length > 0 && (
        <section className="container" style={{ marginTop: '1.5rem' }}>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '0.75rem',
            marginBottom: '1.5rem'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <div style={{
                width: '42px',
                height: '42px',
                borderRadius: '12px',
                background: 'rgba(56, 189, 248, 0.15)',
                border: '1px solid rgba(56, 189, 248, 0.35)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'var(--primary)'
              }}>
                <Gift size={22} />
              </div>
              <div>
                <h2 style={{ fontSize: '1.45rem', fontWeight: 800, color: '#FFF', margin: 0 }}>
                  Gift Cards Oficiales de Roblox
                </h2>
                <p style={{ fontSize: '0.84rem', color: 'var(--text-muted)', margin: 0 }}>
                  Tarjetas digitales con código canjeable directo por Robux en tu cuenta
                </p>
              </div>
            </div>
          </div>

          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))',
            gap: '1.25rem'
          }}>
            {giftCards.map(card => (
              <ProductCard key={card.id} product={card} usdtRate={usdtRate} />
            ))}
          </div>
        </section>
      )}

    </div>
  );
}
