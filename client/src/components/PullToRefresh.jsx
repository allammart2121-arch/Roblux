import React, { useState, useEffect, useRef } from 'react';
import { RefreshCw } from 'lucide-react';

const TRIGGER_THRESHOLD = 64;
const MAX_PULL = 96;

export default function PullToRefresh() {
  const [pullDistance, setPullDistance] = useState(0);
  const [refreshing, setRefreshing] = useState(false);

  const startYRef = useRef(null);
  const pullDistanceRef = useRef(0);
  const refreshingRef = useRef(false);

  useEffect(() => {
    const isInsideOverlayOrScrollable = (target) => {
      if (!target || typeof target.closest !== 'function') return false;
      if (target.closest('.modal-overlay, .cart-drawer, input, textarea, select')) {
        return true;
      }
      return false;
    };

    const handleTouchStart = (e) => {
      if (refreshingRef.current) return;
      if (e.touches.length !== 1) return;
      if (window.scrollY > 2) return;
      if (isInsideOverlayOrScrollable(e.target)) return;

      startYRef.current = e.touches[0].clientY;
    };

    const handleTouchMove = (e) => {
      if (refreshingRef.current || startYRef.current === null) return;
      if (window.scrollY > 2) {
        startYRef.current = null;
        pullDistanceRef.current = 0;
        setPullDistance(0);
        return;
      }

      const deltaY = e.touches[0].clientY - startYRef.current;
      if (deltaY > 6) {
        const damped = Math.min((deltaY - 6) * 0.48, MAX_PULL);
        pullDistanceRef.current = damped;
        setPullDistance(damped);
      } else {
        pullDistanceRef.current = 0;
        setPullDistance(0);
      }
    };

    const handleTouchEnd = () => {
      if (refreshingRef.current || startYRef.current === null) return;
      startYRef.current = null;

      if (pullDistanceRef.current >= TRIGGER_THRESHOLD) {
        refreshingRef.current = true;
        setRefreshing(true);
        setPullDistance(TRIGGER_THRESHOLD);
        setTimeout(() => {
          window.location.reload();
        }, 320);
      } else {
        pullDistanceRef.current = 0;
        setPullDistance(0);
      }
    };

    window.addEventListener('touchstart', handleTouchStart, { passive: true });
    window.addEventListener('touchmove', handleTouchMove, { passive: true });
    window.addEventListener('touchend', handleTouchEnd, { passive: true });
    window.addEventListener('touchcancel', handleTouchEnd, { passive: true });

    return () => {
      window.removeEventListener('touchstart', handleTouchStart);
      window.removeEventListener('touchmove', handleTouchMove);
      window.removeEventListener('touchend', handleTouchEnd);
      window.removeEventListener('touchcancel', handleTouchEnd);
    };
  }, []);

  if (pullDistance <= 0 && !refreshing) return null;

  const isReady = pullDistance >= TRIGGER_THRESHOLD;
  const rotation = refreshing ? 0 : Math.min((pullDistance / TRIGGER_THRESHOLD) * 360, 360);

  return (
    <div
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        zIndex: 9999,
        display: 'flex',
        justifyContent: 'center',
        pointerEvents: 'none',
        transform: `translateY(${Math.max(10, pullDistance - 12)}px)`,
        transition: startYRef.current === null ? 'transform 0.22s ease, opacity 0.22s ease' : 'none',
        opacity: Math.min(pullDistance / 36, 1)
      }}
    >
      <div
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '0.5rem',
          padding: '0.48rem 0.95rem',
          borderRadius: '999px',
          background: 'rgba(10, 18, 28, 0.94)',
          border: isReady || refreshing
            ? '1px solid rgba(56, 189, 248, 0.75)'
            : '1px solid rgba(148, 184, 207, 0.3)',
          boxShadow: isReady || refreshing
            ? '0 8px 24px rgba(56, 189, 248, 0.35)'
            : '0 8px 20px rgba(0, 0, 0, 0.45)',
          color: '#FFF',
          fontSize: '0.78rem',
          fontWeight: 700,
          backdropFilter: 'blur(10px)'
        }}
      >
        <RefreshCw
          size={15}
          color={isReady || refreshing ? 'var(--primary)' : '#94A3B8'}
          style={
            refreshing
              ? { animation: 'ptrSpin 0.75s linear infinite' }
              : { transform: `rotate(${rotation}deg)`, transition: 'transform 0.05s linear' }
          }
        />
        <span>
          {refreshing
            ? 'Actualizando...'
            : isReady
              ? 'Suelta para actualizar'
              : 'Desliza para actualizar'}
        </span>
      </div>
    </div>
  );
}
