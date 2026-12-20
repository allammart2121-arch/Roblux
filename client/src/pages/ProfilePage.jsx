import React, { useState, useEffect } from 'react';
import { ShoppingBag, CheckCircle2, Clock, Receipt, Gift, Copy, Check } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiService } from '../services/api';
import { formatBs } from '../utils/formatBs';

export default function ProfilePage({ onViewInvoice }) {
  const { user, showToast } = useAuth();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [copiedCode, setCopiedCode] = useState(null);
  const [usdtRate, setUsdtRate] = useState(() => {
    const cached = localStorage.getItem('cached_usdt_rate');
    return cached ? parseFloat(cached) : 792;
  });

  useEffect(() => {
    fetchProfileData();
    apiService.getSettings()
      .then(res => {
        if (res.success && res.settings && res.settings.usdtRate) {
          const r = parseFloat(res.settings.usdtRate);
          setUsdtRate(r);
          localStorage.setItem('cached_usdt_rate', String(r));
        }
      })
      .catch(err => console.error('Error fetching settings for profile:', err));

    const interval = setInterval(fetchProfileData, 10000);
    return () => clearInterval(interval);
  }, []);

  const fetchProfileData = async () => {
    try {
      const ordersRes = await apiService.getUserOrders();
      if (ordersRes.success) setOrders(ordersRes.orders);
    } catch (err) {
      console.error('Error loading profile history:', err);
    } finally {
      setLoading(false);
    }
  };

  const getOrderTotalBs = (order) => {
    if (order?.totalAmountBs && parseFloat(order.totalAmountBs) > 0) {
      return Number(parseFloat(order.totalAmountBs).toFixed(2));
    }
    return Number(((parseFloat(order?.totalAmount) || 0) * usdtRate).toFixed(2));
  };

  const copyCode = (code) => {
    const onDone = () => {
      setCopiedCode(code);
      showToast('¡Código Gift Card copiado!');
      setTimeout(() => setCopiedCode(null), 2000);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(code).then(onDone).catch(() => {});
    }
  };

  if (!user) {
    return (
      <div className="container" style={{ padding: '5rem 0', textAlign: 'center' }}>
        <h2>Inicia sesión para ver tus compras y códigos Gift Card.</h2>
      </div>
    );
  }

  return (
    <div className="container" style={{ padding: '2rem 0' }}>
      
      {/* Profile Info Card */}
      <div className="glass-card" style={{ padding: '1.5rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem', marginBottom: '2rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1.1rem' }}>
          <div style={{
            width: '58px',
            height: '58px',
            borderRadius: '18px',
            background: 'var(--primary-gradient)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#04101A',
            fontWeight: 900,
            fontSize: '1.6rem',
            boxShadow: 'var(--shadow-glow)'
          }}>
            {user.username.charAt(0).toUpperCase()}
          </div>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.2rem' }}>
              <h2 style={{ fontSize: '1.35rem', fontWeight: 800, color: '#FFF', margin: 0 }}>{user.username}</h2>
              <span className="badge badge-primary">Cliente Verificado</span>
            </div>
            <p style={{ fontSize: '0.84rem', color: 'var(--text-muted)', margin: 0 }}>
              Aquí puedes revisar tus facturas y copiar los códigos de tus Gift Cards.
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--primary)', fontWeight: 800, fontSize: '0.9rem' }}>
          <ShoppingBag size={18} />
          <span>{orders.length} compra(s) registrada(s)</span>
        </div>
      </div>

      {/* Orders & Gift Card Codes Table */}
      <div className="glass-card" style={{ padding: '1.5rem', overflowX: 'auto' }}>
        <h3 style={{ fontSize: '1.15rem', fontWeight: 800, color: '#FFF', marginBottom: '1.1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <Gift size={20} color="var(--primary)" /> Mis Compras, Facturas y PIN Gift Card
        </h3>

        {loading ? (
          <div style={{ textAlign: 'center', padding: '2.5rem 1rem', color: 'var(--text-muted)' }}>
            Cargando facturas...
          </div>
        ) : orders.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '3rem 1rem', color: 'var(--text-muted)' }}>
            <ShoppingBag size={42} style={{ marginBottom: '0.75rem', opacity: 0.5 }} />
            <p>Aún no has realizado ninguna compra.</p>
          </div>
        ) : (
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.88rem' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--border-color)', color: 'var(--text-muted)' }}>
                <th style={{ padding: '0.8rem' }}>Factura</th>
                <th style={{ padding: '0.8rem' }}>Gift Cards</th>
                <th style={{ padding: '0.8rem' }}>Ref. Pago Móvil</th>
                <th style={{ padding: '0.8rem' }}>Monto Total</th>
                <th style={{ padding: '0.8rem' }}>PIN Gift Card</th>
                <th style={{ padding: '0.8rem' }}>Estado</th>
                <th style={{ padding: '0.8rem', textAlign: 'right' }}>Factura</th>
              </tr>
            </thead>
            <tbody>
              {orders.map(order => {
                const orderBsNum = getOrderTotalBs(order);
                const orderBs = formatBs(orderBsNum);
                const codes = Array.isArray(order.giftCardCodes) ? order.giftCardCodes.filter(Boolean) : [];

                return (
                  <tr key={order.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                    <td style={{ padding: '0.8rem', fontWeight: 700, fontFamily: 'monospace', color: 'var(--primary)' }}>
                      {order.id}
                    </td>
                    <td style={{ padding: '0.8rem', color: '#FFF', fontWeight: 600 }}>
                      {order.items.map(item => `${item.title} (x${item.quantity})`).join(', ')}
                    </td>
                    <td style={{ padding: '0.8rem', fontFamily: 'monospace', color: 'var(--text-muted)' }}>
                      {order.paymentReference || order.paymentDetails?.reference || '—'}
                    </td>
                    <td style={{ padding: '0.8rem' }}>
                      <div data-price={orderBsNum} style={{ fontSize: '0.92rem', color: 'var(--accent-gold)', fontWeight: 800 }}>
                        {orderBs}
                      </div>
                    </td>
                    <td style={{ padding: '0.8rem' }}>
                      {codes.length > 0 ? (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.3rem' }}>
                          {codes.map((c, idx) => (
                            <div key={`${c}-${idx}`} style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
                              <code style={{
                                background: 'rgba(34, 197, 94, 0.14)',
                                border: '1px solid rgba(34, 197, 94, 0.4)',
                                color: '#86EFAC',
                                padding: '0.2rem 0.45rem',
                                borderRadius: '6px',
                                fontWeight: 800,
                                fontSize: '0.8rem'
                              }}>
                                {c}
                              </code>
                              <button
                                type="button"
                                onClick={() => copyCode(c)}
                                className="btn btn-outline btn-sm"
                                style={{ padding: '0.18rem 0.4rem', height: '24px' }}
                                title="Copiar código"
                              >
                                {copiedCode === c ? <Check size={12} color="var(--success)" /> : <Copy size={12} />}
                              </button>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <span style={{ fontSize: '0.78rem', color: 'var(--text-dim)' }}>Esperando verificación...</span>
                      )}
                    </td>
                    <td style={{ padding: '0.8rem' }}>
                      {order.status === 'Entregado' ? (
                        <span className="badge badge-green">
                          <CheckCircle2 size={12} style={{ marginRight: '3px' }} /> {order.status}
                        </span>
                      ) : (
                        <span className="badge badge-gold">
                          <Clock size={12} style={{ marginRight: '3px' }} /> {order.status}
                        </span>
                      )}
                    </td>
                    <td style={{ padding: '0.8rem', textAlign: 'right' }}>
                      <button
                        type="button"
                        onClick={() => onViewInvoice && onViewInvoice(order)}
                        className="btn btn-primary btn-sm"
                        style={{ borderRadius: '999px', padding: '0.32rem 0.75rem' }}
                      >
                        <Receipt size={13} /> Ver Factura
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

    </div>
  );
}
