import React from 'react';
import { ShoppingCart, User, LogOut, Zap, Gamepad2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';

export default function Navbar({ activeCategory, onSelectCategory, onNavigate, currentPage }) {
  const { user, logout, setAuthModal } = useAuth();
  const { totalItems, setIsCartOpen } = useCart();

  return (
    <header style={{
      position: 'sticky',
      top: 0,
      zIndex: 100,
      background: 'rgba(7, 9, 19, 0.85)',
      backdropFilter: 'blur(16px)',
      borderBottom: '1px solid var(--border-color)',
      padding: '0.85rem 0'
    }}>
      <div className="container" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        
        {/* Brand Logo - ROBUX SHOP */}
        <div 
          onClick={() => onNavigate('catalog')}
          style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', cursor: 'pointer' }}
        >
          <img 
            src="/logo.png" 
            alt="ROBUX SHOP" 
            style={{
              width: '44px',
              height: '44px',
              borderRadius: '50%',
              objectFit: 'contain',
              boxShadow: '0 0 15px rgba(56, 189, 248, 0.35)',
              border: '2px solid rgba(80, 118, 141, 0.4)'
            }}
          />
          <div>
            <div style={{ fontSize: '1.25rem', fontWeight: 900, color: '#FFF', display: 'flex', alignItems: 'center', gap: '0.2rem', letterSpacing: '0.02em' }}>
              ROBUX <span style={{ color: 'var(--primary)' }}>SHOP</span>
            </div>
            <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.1em' }}>
              Gift Cards Digitales
            </div>
          </div>
        </div>

        {/* Category Navigation Links - Roblox & PlayStation */}
        <nav style={{ display: 'flex', gap: '0.45rem' }}>
          <button
            onClick={() => {
              onNavigate('catalog');
              onSelectCategory('Roblox');
            }}
            className={`btn btn-sm ${currentPage === 'catalog' && activeCategory !== 'PlayStation' ? 'btn-primary' : 'btn-outline'}`}
            style={{ borderRadius: '20px' }}
          >
            <Zap size={14} />
            Roblox
          </button>
          <button
            onClick={() => {
              onNavigate('catalog');
              onSelectCategory('PlayStation');
            }}
            className={`btn btn-sm ${currentPage === 'catalog' && activeCategory === 'PlayStation' ? 'btn-primary' : 'btn-outline'}`}
            style={{ borderRadius: '20px' }}
          >
            <Gamepad2 size={14} />
            PlayStation
          </button>
        </nav>

        {/* User Profile & Cart Controls (No Wallet / Deposit) */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
          
          {user ? (
            <>
              <button
                onClick={() => onNavigate('profile')}
                className={`btn btn-sm ${currentPage === 'profile' ? 'btn-primary' : 'btn-outline'}`}
                style={{ borderRadius: '30px', gap: '0.5rem' }}
              >
                <User size={16} />
                <span>{user.username}</span>
              </button>

              <button
                onClick={logout}
                title="Cerrar Sesión"
                className="btn btn-outline btn-sm"
                style={{ borderRadius: '50%', width: '38px', height: '38px', padding: 0 }}
              >
                <LogOut size={16} />
              </button>
            </>
          ) : (
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <button
                onClick={() => setAuthModal('login')}
                className="btn btn-outline btn-sm"
              >
                Iniciar Sesión
              </button>
              <button
                onClick={() => setAuthModal('register')}
                className="btn btn-primary btn-sm"
              >
                Registrarse
              </button>
            </div>
          )}

          {/* Cart Drawer Trigger */}
          <button
            onClick={() => setIsCartOpen(true)}
            className="btn btn-secondary btn-sm"
            style={{ borderRadius: '30px', position: 'relative', padding: '0.55rem 1rem' }}
          >
            <ShoppingCart size={18} />
            {totalItems > 0 && (
              <span style={{
                position: 'absolute',
                top: '-6px',
                right: '-6px',
                background: '#FF0055',
                color: '#FFF',
                fontSize: '0.75rem',
                fontWeight: 800,
                width: '20px',
                height: '20px',
                borderRadius: '50%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: '0 0 10px #FF0055'
              }}>
                {totalItems}
              </span>
            )}
          </button>

        </div>

      </div>
    </header>
  );
}
