import React, { useState, useEffect } from 'react';
import { X, Receipt, CheckCircle2, Clock, Copy, Check, Gift, RefreshCw } from 'lucide-react';
import { apiService } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { formatBs } from '../utils/formatBs';

export default function OrderInvoiceModal({ orderData, onClose }) {
  const { showToast } = useAuth();
  const [liveOrder, setLiveOrder] = useState(orderData);
  const [copiedCode, setCopiedCode] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    setLiveOrder(orderData);
  }, [orderData]);

  // Poll order status every 5 seconds while waiting for Gift Card code delivery
  useEffect(() => {
    if (!orderData?.id) return;
    if (liveOrder?.status === 'Entregado' && liveOrder?.giftCardCodes?.length > 0) return;

    const pollOrder = async () => {
      try {
        const res = await apiService.getOrderById(orderData.id);
        if (res.success && res.order) {
          setLiveOrder(res.order);
        }
      } catch {
        // Ignore transient polling errors
      }
    };

    const interval = setInterval(pollOrder, 5000);
    return () => clearInterval(interval);
  }, [orderData?.id, liveOrder?.status, liveOrder?.giftCardCodes?.length]);

  if (!liveOrder) return null;

  const handleManualRefresh = async () => {
    setRefreshing(true);
    try {
      const res = await apiService.getOrderById(liveOrder.id);
      if (res.success && res.order) {
        setLiveOrder(res.order);
        showToast('Factura actualizada.');
      }
    } catch {
      showToast('No se pudo actualizar en este momento.', 'error');
    } finally {
      setRefreshing(false);
    }
  };

  const copyCode = (code, idx) => {
    const onDone = () => {
      setCopiedCode(idx);
      showToast('¡Código Gift Card copiado!');
      setTimeout(() => setCopiedCode(null), 2200);
    };

    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(code).then(onDone).catch(() => {});
    } else {
      try {
        const ta = document.createElement('textarea');
        ta.value = code;
        ta.style.position = 'fixed';
        ta.style.left = '-9999px';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        ta.remove();
        onDone();
      } catch {
        showToast('No se pudo copiar automáticamente.', 'error');
      }
    }
  };

  const cachedRate = parseFloat(localStorage.getItem('cached_usdt_rate') || '792') || 792;
  const totalBsNum = liveOrder.totalAmountBs && liveOrder.totalAmountBs > 0
    ? Number(liveOrder.totalAmountBs)
    : Number(((liveOrder.totalAmount || 0) * cachedRate).toFixed(2));
  const totalBsFormatted = formatBs(totalBsNum);

  const codes = Array.isArray(liveOrder.giftCardCodes) ? liveOrder.giftCardCodes.filter(Boolean) : [];
  const isDelivered = liveOrder.status === 'Entregado' && codes.length > 0;
  const hasPlayStation = liveOrder.items?.some(i => i.category?.toLowerCase() === 'playstation');
  const hasRoblox = liveOrder.items?.some(i => i.category?.toLowerCase() !== 'playstation');

  return (
    <div className="modal-overlay" style={{ zIndex: 10000 }}>
      <div className="glass-card" style={{
        width: '100%',
        maxWidth: '520px',
        maxHeight: '92vh',
        overflowY: 'auto',
        padding: '1.75rem',
        position: 'relative',
        border: isDelivered ? '1px solid var(--success)' : '1px solid rgba(56, 189, 248, 0.45)',
        boxShadow: isDelivered ? '0 0 32px rgba(34, 197, 94, 0.25)' : '0 0 32px rgba(56, 189, 248, 0.25)'
      }}>
        {/* Close Button */}
        <button
          type="button"
          onClick={onClose}
          className="btn btn-outline btn-sm"
          style={{ position: 'absolute', top: '1rem', right: '1rem', borderRadius: '50%', width: '34px', height: '34px', padding: 0 }}
        >
          <X size={17} />
        </button>

        {/* Invoice Brand Header */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1.15rem', paddingRight: '2.2rem' }}>
          <div style={{
            width: '46px',
            height: '46px',
            borderRadius: '14px',
            background: isDelivered ? 'rgba(34, 197, 94, 0.18)' : 'rgba(56, 189, 248, 0.16)',
            border: isDelivered ? '1px solid var(--success)' : '1px solid rgba(56, 189, 248, 0.4)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: isDelivered ? 'var(--success)' : 'var(--primary)',
            flexShrink: 0
          }}>
            <Receipt size={24} />
          </div>
          <div>
            <div style={{ fontSize: '0.72rem', fontWeight: 800, letterSpacing: '0.08em', color: 'var(--primary)', textTransform: 'uppercase' }}>
              ROBUX SHOP • FACTURA DIGITAL
            </div>
            <h2 style={{ fontSize: '1.25rem', fontWeight: 900, color: '#FFF', margin: 0 }}>
              Factura {liveOrder.id}
            </h2>
          </div>
        </div>

        {/* Status & Payment Metadata */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          gap: '0.6rem',
          background: 'rgba(15, 23, 42, 0.7)',
          border: '1px solid var(--border-color)',
          borderRadius: '12px',
          padding: '0.85rem',
          marginBottom: '1rem',
          fontSize: '0.8rem'
        }}>
          <div>
            <div style={{ color: 'var(--text-dim)', fontSize: '0.7rem' }}>Fecha</div>
            <div style={{ color: '#FFF', fontWeight: 700 }}>
              {liveOrder.createdAt ? new Date(liveOrder.createdAt).toLocaleString() : 'Ahora'}
            </div>
          </div>
          <div>
            <div style={{ color: 'var(--text-dim)', fontSize: '0.7rem' }}>Estado</div>
            <div style={{ marginTop: '2px' }}>
              {isDelivered ? (
                <span className="badge badge-green"><CheckCircle2 size={12} style={{ marginRight: '4px' }} /> ENTREGADO</span>
              ) : (
                <span className="badge badge-gold"><Clock size={12} style={{ marginRight: '4px' }} /> {liveOrder.status || 'PENDIENTE'}</span>
              )}
            </div>
          </div>
          <div>
            <div style={{ color: 'var(--text-dim)', fontSize: '0.7rem' }}>Método de Pago</div>
            <div style={{ color: '#FFF', fontWeight: 700 }}>Pago Móvil</div>
          </div>
          <div>
            <div style={{ color: 'var(--text-dim)', fontSize: '0.7rem' }}>Referencia</div>
            <div style={{ color: 'var(--primary)', fontWeight: 800, fontFamily: 'monospace' }}>
              {liveOrder.paymentReference || liveOrder.paymentDetails?.reference || 'N/A'}
            </div>
          </div>
        </div>

        {/* Purchased Gift Cards Breakdown */}
        <div style={{
          background: 'rgba(255, 255, 255, 0.03)',
          border: '1px solid var(--border-color)',
          borderRadius: '12px',
          padding: '0.9rem',
          marginBottom: '1rem'
        }}>
          <div style={{ fontSize: '0.74rem', fontWeight: 800, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '0.55rem' }}>
            Detalle de Gift Cards
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
            {(liveOrder.items || []).map((item, idx) => {
              const lineBs = item.itemTotalBs && item.itemTotalBs > 0
                ? item.itemTotalBs
                : Number(((item.itemTotal || item.price * item.quantity || 0) * cachedRate).toFixed(2));
              return (
                <div
                  key={`${item.productId}-${idx}`}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    fontSize: '0.86rem',
                    paddingBottom: '0.4rem',
                    borderBottom: '1px solid rgba(255,255,255,0.06)'
                  }}
                >
                  <span style={{ color: '#FFF', fontWeight: 700 }}>
                    {item.title} <span style={{ color: 'var(--text-muted)', fontWeight: 600 }}>x{item.quantity}</span>
                  </span>
                  <strong style={{ color: 'var(--accent-gold)' }}>{formatBs(lineBs)}</strong>
                </div>
              );
            })}
          </div>

          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginTop: '0.65rem',
            paddingTop: '0.45rem'
          }}>
            <span style={{ fontSize: '0.92rem', fontWeight: 700, color: '#FFF' }}>Total Pagado</span>
            <span data-price={totalBsNum} style={{ fontSize: '1.3rem', fontWeight: 900, color: 'var(--accent-gold)' }}>
              {totalBsFormatted}
            </span>
          </div>
        </div>

        {/* GIFT CARD CODE SECTION */}
        <div style={{
          background: isDelivered
            ? 'linear-gradient(135deg, rgba(34, 197, 94, 0.14) 0%, rgba(16, 185, 129, 0.06) 100%)'
            : 'linear-gradient(135deg, rgba(251, 191, 36, 0.12) 0%, rgba(15, 23, 42, 0.6) 100%)',
          border: isDelivered ? '1px solid rgba(34, 197, 94, 0.45)' : '1px solid rgba(251, 191, 36, 0.35)',
          borderRadius: '14px',
          padding: '1rem',
          marginBottom: '1.15rem'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.6rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', fontWeight: 800, fontSize: '0.88rem', color: '#FFF' }}>
              <Gift size={18} color={isDelivered ? 'var(--success)' : 'var(--accent-gold)'} />
              <span>{isDelivered ? 'PIN de tu Gift Card' : 'PIN de tu Gift Card en Proceso'}</span>
            </div>

            {!isDelivered && (
              <button
                type="button"
                onClick={handleManualRefresh}
                disabled={refreshing}
                className="btn btn-outline btn-sm"
                style={{ padding: '0.2rem 0.55rem', fontSize: '0.72rem', borderRadius: '999px' }}
              >
                <RefreshCw size={12} /> {refreshing ? '...' : 'Actualizar'}
              </button>
            )}
          </div>

          {isDelivered ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
              {codes.map((code, idx) => (
                <div
                  key={`${code}-${idx}`}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '0.6rem',
                    background: 'rgba(6, 12, 22, 0.9)',
                    border: '1px solid rgba(34, 197, 94, 0.4)',
                    borderRadius: '10px',
                    padding: '0.65rem 0.8rem'
                  }}
                >
                  <code style={{
                    fontSize: '0.98rem',
                    fontWeight: 900,
                    color: '#86EFAC',
                    letterSpacing: '0.06em',
                    wordBreak: 'break-all'
                  }}>
                    {code}
                  </code>
                  <button
                    type="button"
                    onClick={() => copyCode(code, idx)}
                    className="btn btn-sm btn-primary"
                    style={{ padding: '0.32rem 0.7rem', borderRadius: '8px', flexShrink: 0 }}
                  >
                    {copiedCode === idx ? <Check size={14} /> : <Copy size={14} />}
                    {copiedCode === idx ? 'Copiado' : 'Copiar'}
                  </button>
                </div>
              ))}

              <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', marginTop: '0.25rem', lineHeight: 1.45 }}>
                {hasRoblox && (
                  <div>• Canjea tu Gift Card de Roblox en <strong>roblox.com/redeem</strong>.</div>
                )}
                {hasPlayStation && (
                  <div>• Canjea tu Gift Card de PlayStation en <strong>PlayStation Store → Canjear códigos</strong>.</div>
                )}
              </div>
            </div>
          ) : (
            <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', margin: 0, lineHeight: 1.5 }}>
              Hemos recibido tu referencia de Pago Móvil. En cuanto el administrador verifique el pago y cargue tu PIN, aparecerá automáticamente aquí y en tu perfil (<strong>Mis Compras y Facturas</strong>).
            </p>
          )}
        </div>

        <button
          type="button"
          onClick={onClose}
          className="btn btn-outline btn-md"
          style={{ width: '100%' }}
        >
          Cerrar Factura
        </button>
      </div>
    </div>
  );
}
