import React, { useState, useEffect } from 'react';
import { X, Trash2, Plus, Minus, ShoppingBag, Smartphone, ArrowRight, Copy, Check } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { apiService } from '../services/api';
import { formatBs, getProductPriceBs } from '../utils/formatBs';

export default function CartDrawer({ onOrderCreated }) {
  const { cartItems, isCartOpen, setIsCartOpen, removeFromCart, updateQuantity, clearCart } = useCart();
  const { user, setAuthModal, showToast } = useAuth();

  const [paymentReference, setPaymentReference] = useState('');
  const [loading, setLoading] = useState(false);
  const [copiedField, setCopiedField] = useState(null);
  const [settings, setSettings] = useState(() => ({
    usdtRate: parseFloat(localStorage.getItem('cached_usdt_rate') || '792') || 792,
    pagoMovilBank: 'MERCANTIL ( 0105)',
    pagoMovilPhone: '04128952564',
    pagoMovilId: '36145039'
  }));

  useEffect(() => {
    if (isCartOpen) {
      apiService.getSettings()
        .then(res => {
          if (res.success && res.settings) {
            setSettings(prev => ({
              ...prev,
              ...res.settings,
              usdtRate: parseFloat(res.settings.usdtRate) || prev.usdtRate
            }));
            if (res.settings.usdtRate) {
              localStorage.setItem('cached_usdt_rate', String(res.settings.usdtRate));
            }
          }
        })
        .catch(err => console.error('Error fetching settings for cart:', err));
    }
  }, [isCartOpen]);

  if (!isCartOpen) return null;

  const rateNum = parseFloat(settings.usdtRate) || 792;
  const totalInBsNum = cartItems.reduce(
    (sum, item) => sum + getProductPriceBs(item.product, rateNum) * item.quantity,
    0
  );
  const totalInBs = formatBs(totalInBsNum);

  const copyToClipboard = (text, fieldName) => {
    const onCopied = () => {
      setCopiedField(fieldName);
      showToast(fieldName === 'all' ? '¡Datos de Pago Móvil copiados!' : `¡${fieldName} copiado!`);
      setTimeout(() => setCopiedField(null), 2200);
    };

    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(onCopied).catch(() => {});
    } else {
      try {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.style.position = 'fixed';
        ta.style.left = '-9999px';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        ta.remove();
        onCopied();
      } catch {
        showToast('No se pudo copiar automáticamente.', 'error');
      }
    }
  };

  const handleCopyAllPayment = () => {
    const text =
      `DATOS PAGO MÓVIL ROBUX SHOP:\n` +
      `Banco: ${settings.pagoMovilBank}\n` +
      `Teléfono: ${settings.pagoMovilPhone}\n` +
      `Cédula / RIF: ${settings.pagoMovilId}\n` +
      `Monto Exacto: ${totalInBs}`;
    copyToClipboard(text, 'all');
  };

  const handleCheckout = async (e) => {
    if (e) e.preventDefault();

    if (!user) {
      showToast('Inicia sesión para poder confirmar tu compra y ver tu factura.', 'error');
      setAuthModal('login');
      return;
    }

    if (cartItems.length === 0) {
      showToast('Tu carrito está vacío.', 'error');
      return;
    }

    if (!paymentReference.trim()) {
      showToast('Ingresa el número de referencia de tu Pago Móvil.', 'error');
      return;
    }

    setLoading(true);
    try {
      const orderPayload = {
        items: cartItems.map(item => ({
          productId: item.product.id,
          quantity: item.quantity
        })),
        paymentMethod: 'pago_movil',
        paymentReference: paymentReference.trim()
      };

      const res = await apiService.checkout(orderPayload);
      if (res.success) {
        showToast(res.message || '¡Pago Móvil registrado! Factura generada.');
        const createdOrder = res.order;
        setPaymentReference('');
        clearCart();
        setIsCartOpen(false);

        if (onOrderCreated) {
          onOrderCreated(createdOrder);
        }
      }
    } catch (err) {
      showToast(err.message || 'Error al registrar el pago.', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{
      position: 'fixed',
      inset: 0,
      zIndex: 999,
      background: 'rgba(5, 7, 15, 0.8)',
      backdropFilter: 'blur(6px)',
      display: 'flex',
      justifyContent: 'flex-end'
    }}>
      <div
        className="cart-drawer"
        style={{
          width: '100%',
          maxWidth: '460px',
          height: '100%',
          background: '#0B0E17',
          borderLeft: '1px solid var(--border-color)',
          display: 'flex',
          flexDirection: 'column',
          boxShadow: '-10px 0 30px rgba(0,0,0,0.8)',
          animation: 'slideLeft 0.3s ease-out'
        }}
      >
        {/* Drawer Header */}
        <div style={{
          padding: '1.15rem 1.35rem',
          borderBottom: '1px solid var(--border-color)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          background: 'rgba(15, 23, 42, 0.7)'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
            <ShoppingBag color="var(--primary)" size={22} />
            <h2 style={{ fontSize: '1.15rem', fontWeight: 800, color: '#FFF', margin: 0 }}>Carrito de Compras</h2>
          </div>
          <button
            type="button"
            onClick={() => setIsCartOpen(false)}
            className="btn btn-outline btn-sm"
            style={{ borderRadius: '50%', width: '36px', height: '36px', padding: 0 }}
          >
            <X size={18} />
          </button>
        </div>

        {/* Drawer Body - Gift Cards List + Pago Móvil Checkout */}
        <div style={{ flexGrow: 1, overflowY: 'auto', padding: '1.15rem' }}>
          {cartItems.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '4rem 1rem', color: 'var(--text-muted)' }}>
              <ShoppingBag size={48} color="var(--text-dim)" style={{ marginBottom: '1rem' }} />
              <h3 style={{ fontSize: '1.1rem', color: '#FFF', marginBottom: '0.5rem' }}>Tu carrito está vacío</h3>
              <p style={{ fontSize: '0.85rem' }}>Añade Gift Cards de Roblox o PlayStation para comenzar.</p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
              {cartItems.map(item => {
                const isPsItem = item.product?.category?.toLowerCase() === 'playstation';
                const itemTotalBsNum = getProductPriceBs(item.product, rateNum) * item.quantity;
                const itemTotalBs = formatBs(itemTotalBsNum);
                return (
                  <div
                    key={item.product.id}
                    data-price={itemTotalBsNum}
                    style={{
                      background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.04) 0%, rgba(255, 255, 255, 0.01) 100%)',
                      border: isPsItem ? '1px solid rgba(59, 130, 246, 0.25)' : '1px solid rgba(255, 255, 255, 0.08)',
                      borderRadius: '14px',
                      padding: '0.8rem',
                      display: 'flex',
                      gap: '0.75rem',
                      alignItems: 'center',
                      boxShadow: '0 4px 15px rgba(0, 0, 0, 0.25)'
                    }}
                  >
                    <div style={{
                      width: '44px',
                      height: '44px',
                      borderRadius: '12px',
                      background: isPsItem
                        ? 'linear-gradient(135deg, #003087 0%, #0070D1 100%)'
                        : 'linear-gradient(135deg, rgba(80, 118, 141, 0.25) 0%, rgba(56, 189, 248, 0.2) 100%)',
                      border: isPsItem
                        ? '1px solid rgba(147, 197, 253, 0.5)'
                        : '1px solid rgba(56, 189, 248, 0.35)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0
                    }}>
                      <span style={{ fontSize: '0.84rem', fontWeight: 900, color: isPsItem ? '#FFF' : 'var(--primary)' }}>
                        {isPsItem ? 'PS' : 'GC'}
                      </span>
                    </div>

                    <div style={{ flexGrow: 1, minWidth: 0 }}>
                      <div style={{
                        fontSize: '0.88rem',
                        fontWeight: 800,
                        color: '#FFF',
                        marginBottom: '0.18rem',
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis'
                      }}>
                        {item.product.title}
                      </div>
                      <div style={{ fontSize: '0.94rem', color: 'var(--accent-gold)', fontWeight: 800 }}>
                        {itemTotalBs}
                      </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexShrink: 0 }}>
                      <div style={{
                        display: 'flex',
                        alignItems: 'center',
                        background: 'rgba(15, 23, 42, 0.85)',
                        border: '1px solid rgba(255, 255, 255, 0.1)',
                        borderRadius: '10px',
                        padding: '2px'
                      }}>
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.product.id, item.quantity - 1)}
                          style={{
                            width: '26px',
                            height: '26px',
                            borderRadius: '7px',
                            border: 'none',
                            background: 'rgba(255, 255, 255, 0.06)',
                            color: '#FFF',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            cursor: 'pointer'
                          }}
                          title="Restar 1"
                        >
                          <Minus size={12} strokeWidth={2.5} />
                        </button>

                        <span style={{
                          fontSize: '0.84rem',
                          fontWeight: 800,
                          color: '#FFF',
                          minWidth: '24px',
                          textAlign: 'center'
                        }}>
                          {item.quantity}
                        </span>

                        <button
                          type="button"
                          onClick={() => updateQuantity(item.product.id, item.quantity + 1)}
                          style={{
                            width: '26px',
                            height: '26px',
                            borderRadius: '7px',
                            border: 'none',
                            background: 'rgba(255, 255, 255, 0.06)',
                            color: '#FFF',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            cursor: 'pointer'
                          }}
                          title="Sumar 1"
                        >
                          <Plus size={12} strokeWidth={2.5} />
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => removeFromCart(item.product.id)}
                        style={{
                          width: '32px',
                          height: '32px',
                          borderRadius: '9px',
                          border: '1px solid rgba(239, 68, 68, 0.3)',
                          background: 'rgba(239, 68, 68, 0.12)',
                          color: '#FF6B6B',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          cursor: 'pointer',
                          flexShrink: 0
                        }}
                        title="Eliminar producto"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>
                );
              })}

              {/* DIRECT PAGO MOVIL DETAILS BOX */}
              <div style={{
                marginTop: '0.35rem',
                background: 'rgba(56, 189, 248, 0.06)',
                border: '1px solid rgba(56, 189, 248, 0.28)',
                borderRadius: '14px',
                padding: '0.95rem',
                display: 'flex',
                flexDirection: 'column',
                gap: '0.5rem',
                fontSize: '0.82rem'
              }}>
                <div style={{ color: 'var(--primary)', fontWeight: 800, display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                  <Smartphone size={17} /> Paga directo por Pago Móvil (Tasa BCV)
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', color: 'var(--text-muted)' }}>
                  <span>Banco: <strong style={{ color: '#FFF' }}>{settings.pagoMovilBank}</strong></span>
                  <button
                    type="button"
                    onClick={() => copyToClipboard(settings.pagoMovilBank, 'Banco')}
                    className="btn btn-outline btn-sm"
                    style={{ padding: '0.15rem 0.4rem', height: '22px', fontSize: '0.7rem' }}
                  >
                    {copiedField === 'Banco' ? <Check size={12} color="var(--success)" /> : <Copy size={12} />}
                  </button>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', color: 'var(--text-muted)' }}>
                  <span>Teléfono: <strong style={{ color: '#FFF' }}>{settings.pagoMovilPhone}</strong></span>
                  <button
                    type="button"
                    onClick={() => copyToClipboard(String(settings.pagoMovilPhone).replace(/[^0-9]/g, ''), 'Teléfono')}
                    className="btn btn-outline btn-sm"
                    style={{ padding: '0.15rem 0.4rem', height: '22px', fontSize: '0.7rem' }}
                  >
                    {copiedField === 'Teléfono' ? <Check size={12} color="var(--success)" /> : <Copy size={12} />}
                  </button>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', color: 'var(--text-muted)' }}>
                  <span>Cédula / RIF: <strong style={{ color: '#FFF' }}>{settings.pagoMovilId}</strong></span>
                  <button
                    type="button"
                    onClick={() => copyToClipboard(String(settings.pagoMovilId).replace(/[^0-9A-Za-z]/g, ''), 'Cédula')}
                    className="btn btn-outline btn-sm"
                    style={{ padding: '0.15rem 0.4rem', height: '22px', fontSize: '0.7rem' }}
                  >
                    {copiedField === 'Cédula' ? <Check size={12} color="var(--success)" /> : <Copy size={12} />}
                  </button>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', color: 'var(--accent-gold)', fontWeight: 800 }}>
                  <span>Monto Exacto: <strong style={{ color: '#FFF' }}>{totalInBs}</strong></span>
                  <button
                    type="button"
                    onClick={() => copyToClipboard(String(totalInBsNum), 'Monto')}
                    className="btn btn-outline btn-sm"
                    style={{ padding: '0.15rem 0.4rem', height: '22px', fontSize: '0.7rem' }}
                  >
                    {copiedField === 'Monto' ? <Check size={12} color="var(--success)" /> : <Copy size={12} />}
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleCopyAllPayment}
                  className="btn btn-sm"
                  style={{
                    width: '100%',
                    marginTop: '0.2rem',
                    background: copiedField === 'all' ? 'rgba(34, 197, 94, 0.2)' : 'rgba(56, 189, 248, 0.15)',
                    border: copiedField === 'all' ? '1px solid var(--success)' : '1px solid var(--primary)',
                    color: copiedField === 'all' ? 'var(--success)' : 'var(--primary)',
                    fontWeight: 700
                  }}
                >
                  {copiedField === 'all' ? <Check size={15} /> : <Copy size={15} />}
                  {copiedField === 'all' ? '¡Datos Copiados!' : 'Copiar Datos de Pago Móvil'}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Drawer Footer - Reference Input & Confirm Pago Móvil */}
        {cartItems.length > 0 && (
          <form
            onSubmit={handleCheckout}
            style={{
              padding: '1.1rem 1.25rem',
              borderTop: '1px solid var(--border-color)',
              background: 'rgba(15, 23, 42, 0.85)'
            }}
          >
            <div style={{ marginBottom: '0.85rem' }}>
              <label style={{ display: 'block', fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: '0.3rem', fontWeight: 600 }}>
                Número de Referencia del Pago Móvil:
              </label>
              <input
                type="text"
                className="input-field"
                placeholder="Ej: 849204"
                value={paymentReference}
                onChange={(e) => setPaymentReference(e.target.value)}
                required
              />
            </div>

            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '0.85rem',
              background: 'rgba(255, 255, 255, 0.04)',
              padding: '0.75rem 0.85rem',
              borderRadius: '10px'
            }}>
              <span style={{ fontSize: '0.88rem', color: 'var(--text-muted)' }}>Total a Pagar:</span>
              <span data-price={totalInBsNum} style={{ fontSize: '1.4rem', fontWeight: 900, color: 'var(--accent-gold)' }}>
                {totalInBs}
              </span>
            </div>

            <button
              type="submit"
              disabled={loading}
              data-price={totalInBsNum}
              className="btn btn-primary btn-lg"
              style={{ width: '100%' }}
            >
              {loading ? 'Generando Factura...' : `Confirmar Pago Móvil (${totalInBs})`}
              <ArrowRight size={18} />
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
