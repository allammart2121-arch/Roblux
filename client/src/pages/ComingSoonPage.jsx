import React from 'react';
import { Clock, Headphones, MessageCircle, Sparkles } from 'lucide-react';

export default function ComingSoonPage() {
  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '2rem 1.25rem',
      position: 'relative',
      overflow: 'hidden',
      background: 'radial-gradient(circle at top center, rgba(56, 189, 248, 0.22) 0%, rgba(10, 18, 26, 0.98) 55%, #060B11 100%)',
      textAlign: 'center'
    }}>
      <div className="glass-card" style={{
        width: '100%',
        maxWidth: '520px',
        padding: '2.6rem 1.75rem',
        borderRadius: '24px',
        border: '1px solid rgba(56, 189, 248, 0.32)',
        background: 'linear-gradient(160deg, rgba(16, 30, 46, 0.92) 0%, rgba(8, 15, 24, 0.97) 100%)',
        boxShadow: '0 0 48px rgba(56, 189, 248, 0.2)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center'
      }}>
        {/* Brand Emblem */}
        <div style={{
          width: '92px',
          height: '92px',
          borderRadius: '50%',
          padding: '4px',
          background: 'linear-gradient(135deg, rgba(56, 189, 248, 0.65) 0%, rgba(80, 118, 141, 0.35) 100%)',
          boxShadow: '0 0 32px rgba(56, 189, 248, 0.4)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          marginBottom: '1.25rem'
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

        <div style={{
          fontSize: '0.95rem',
          fontWeight: 900,
          letterSpacing: '0.14em',
          color: '#FFF',
          marginBottom: '0.9rem'
        }}>
          ROBUX <span style={{ color: 'var(--primary)' }}>SHOP</span>
        </div>

        {/* Status Pill */}
        <div style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '0.45rem',
          padding: '0.35rem 0.95rem',
          borderRadius: '999px',
          background: 'rgba(251, 191, 36, 0.14)',
          border: '1px solid rgba(251, 191, 36, 0.45)',
          color: '#FDE68A',
          fontSize: '0.78rem',
          fontWeight: 800,
          letterSpacing: '0.06em',
          marginBottom: '1rem'
        }}>
          <Sparkles size={14} />
          <span>MUY PRONTO</span>
        </div>

        {/* Main PROXIMAMENTE Title */}
        <h1 style={{
          fontSize: 'clamp(2.1rem, 8vw, 3.3rem)',
          fontWeight: 900,
          letterSpacing: '0.06em',
          lineHeight: 1.08,
          margin: '0 0 0.85rem 0',
          background: 'linear-gradient(135deg, #FFFFFF 0%, #38BDF8 55%, #FBBF24 100%)',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent'
        }}>
          PRÓXIMAMENTE
        </h1>

        <p style={{
          fontSize: '1.05rem',
          fontWeight: 700,
          color: '#E2F1FA',
          lineHeight: 1.5,
          maxWidth: '400px',
          margin: '0 0 1.35rem 0'
        }}>
          Habla con soporte para pedir tus Robux
        </p>

        <div style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '0.45rem',
          color: '#93C5FD',
          fontSize: '0.78rem',
          fontWeight: 700,
          marginBottom: '1.5rem'
        }}>
          <Clock size={15} />
          <span>Estamos preparando la página — te atendemos directo por WhatsApp</span>
        </div>

        {/* Soporte & Canal de WhatsApp */}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.65rem', width: '100%' }}>
          <a
            href="https://wa.me/584128952564?text=Hola%2C%20quiero%20pedir%20mis%20Robux%20en%20ROBUX%20SHOP"
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-md"
            style={{
              background: 'linear-gradient(135deg, #38BDF8 0%, #2563EB 100%)',
              color: '#FFF',
              fontWeight: 800,
              borderRadius: '999px',
              padding: '0.68rem 1.4rem',
              boxShadow: '0 4px 18px rgba(56, 189, 248, 0.35)',
              fontSize: '0.92rem',
              width: '100%',
              maxWidth: '250px'
            }}
          >
            <Headphones size={17} />
            Soporte
          </a>

          <a
            href="https://whatsapp.com/channel/0029VbESOem0QeagTZFDty1o"
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-md"
            style={{
              background: 'linear-gradient(135deg, #25D366 0%, #128C7E 100%)',
              color: '#FFF',
              fontWeight: 800,
              borderRadius: '999px',
              padding: '0.65rem 1.4rem',
              boxShadow: '0 4px 18px rgba(37, 211, 102, 0.38)',
              fontSize: '0.88rem',
              width: '100%',
              maxWidth: '250px'
            }}
          >
            <MessageCircle size={17} />
            Canal de WhatsApp
          </a>
        </div>
      </div>

      <div style={{ marginTop: '1.5rem', fontSize: '0.75rem', color: 'var(--text-dim)' }}>
        ROBUX SHOP © 2026
      </div>
    </div>
  );
}
