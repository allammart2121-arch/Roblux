import React from 'react';
import { ShieldCheck, Gift, Lock, Receipt, MessageCircle, Headphones } from 'lucide-react';

export default function Footer() {
  return (
    <footer style={{
      background: 'rgba(5, 7, 15, 0.95)',
      borderTop: '1px solid var(--border-color)',
      padding: '3rem 0 1.5rem 0',
      marginTop: 'auto'
    }}>
      <div className="container">
        
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
          gap: '2rem',
          marginBottom: '2.5rem'
        }}>
          {/* Brand Col - ROBUX SHOP */}
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', marginBottom: '0.75rem' }}>
              <img 
                src="/logo.png" 
                alt="ROBUX SHOP" 
                style={{
                  width: '38px',
                  height: '38px',
                  borderRadius: '50%',
                  objectFit: 'contain',
                  boxShadow: '0 0 12px rgba(56, 189, 248, 0.35)',
                  border: '1px solid rgba(80, 118, 141, 0.4)'
                }}
              />
              <span style={{ fontSize: '1.25rem', fontWeight: 900, color: '#FFF' }}>
                ROBUX <span style={{ color: 'var(--primary)' }}>SHOP</span>
              </span>
            </div>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', lineHeight: 1.6 }}>
              Tienda digital de Gift Cards de Roblox y PlayStation con precios exclusivamente en Bolívares (Pago Móvil y Transferencia Bancaria • Tasa BCV).
            </p>
          </div>

          {/* Guarantee 1 */}
          <div style={{ display: 'flex', gap: '0.75rem' }}>
            <Gift color="var(--primary)" size={24} style={{ flexShrink: 0 }} />
            <div>
              <h4 style={{ fontSize: '0.95rem', fontWeight: 700, color: '#FFF', marginBottom: '0.2rem' }}>Códigos Gift Card Digitales</h4>
              <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Recibe tu código oficial canjeable sin compartir tu cuenta ni contraseña.</p>
            </div>
          </div>

          {/* Guarantee 2 */}
          <div style={{ display: 'flex', gap: '0.75rem' }}>
            <Receipt color="var(--accent-gold)" size={24} style={{ flexShrink: 0 }} />
            <div>
              <h4 style={{ fontSize: '0.95rem', fontWeight: 700, color: '#FFF', marginBottom: '0.2rem' }}>Factura Digital Inmediata</h4>
              <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Cada compra genera su factura con monto exacto en Bs y entrega del código.</p>
            </div>
          </div>

          {/* Guarantee 3 */}
          <div style={{ display: 'flex', gap: '0.75rem' }}>
            <ShieldCheck color="var(--success)" size={24} style={{ flexShrink: 0 }} />
            <div>
              <h4 style={{ fontSize: '0.95rem', fontWeight: 700, color: '#FFF', marginBottom: '0.2rem' }}>Pago Móvil Seguro</h4>
              <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Paga directo desde el carrito sin recargas previas ni billeteras.</p>
            </div>
          </div>
        </div>

        <hr style={{ border: 'none', borderTop: '1px solid rgba(255,255,255,0.08)', marginBottom: '1.5rem' }} />

        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '1rem',
          fontSize: '0.8rem',
          color: 'var(--text-dim)'
        }}>
          <div>
            ROBUX SHOP © 2026 - Todos los derechos reservados.
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', flexWrap: 'wrap' }}>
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
                padding: '0.38rem 0.9rem',
                fontSize: '0.78rem'
              }}
            >
              <Headphones size={14} />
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
                padding: '0.38rem 0.9rem',
                fontSize: '0.78rem'
              }}
            >
              <MessageCircle size={14} />
              Canal de WhatsApp
            </a>

            <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
              <Lock size={14} color="var(--success)" />
              <span>Conexión Encriptada SSL</span>
            </div>
          </div>
        </div>

      </div>
    </footer>
  );
}
