import React, { useState, useEffect } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { CartProvider } from './context/CartContext';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import CatalogPage from './pages/CatalogPage';
import ComingSoonPage from './pages/ComingSoonPage';
import ProfilePage from './pages/ProfilePage';
import AdminDashboardPage from './pages/AdminDashboardPage';
import CartDrawer from './components/CartDrawer';
import OrderInvoiceModal from './components/OrderInvoiceModal';
import AuthModals from './components/AuthModals';
import PullToRefresh from './components/PullToRefresh';
import { apiService } from './services/api';
import { CheckCircle2, AlertCircle } from 'lucide-react';

function AppContent() {
  const { toast } = useAuth();
  const [currentPage, setCurrentPage] = useState('catalog'); // 'catalog' | 'profile' | 'admin'
  const [activeCategory, setActiveCategory] = useState('Roblox');
  const [activeInvoiceOrder, setActiveInvoiceOrder] = useState(null);
  const [comingSoonMode, setComingSoonMode] = useState(() => {
    const cached = localStorage.getItem('cached_coming_soon');
    return cached === null ? true : cached === 'true';
  });

  useEffect(() => {
    const checkSiteMode = () => {
      apiService.getSettings()
        .then(res => {
          if (res.success && res.settings && typeof res.settings.comingSoonMode === 'boolean') {
            setComingSoonMode(res.settings.comingSoonMode);
            localStorage.setItem('cached_coming_soon', String(res.settings.comingSoonMode));
          }
        })
        .catch(() => {});
    };

    checkSiteMode();
    const interval = setInterval(checkSiteMode, 30000);
    window.addEventListener('focus', checkSiteMode);
    return () => {
      clearInterval(interval);
      window.removeEventListener('focus', checkSiteMode);
    };
  }, []);

  const handleSelectCategory = (cat) => {
    setActiveCategory(cat);
    setCurrentPage('catalog');
  };

  if (comingSoonMode) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
        <PullToRefresh />
        <ComingSoonPage />
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
      <PullToRefresh />
      
      {/* Toast Notification */}
      {toast && (
        <div className={`toast ${toast.type === 'error' ? 'toast-error' : 'toast-success'}`}>
          {toast.type === 'error' ? <AlertCircle size={20} /> : <CheckCircle2 size={20} />}
          <span>{toast.message}</span>
        </div>
      )}

      {/* Main Navbar */}
      <Navbar
        activeCategory={activeCategory}
        onSelectCategory={handleSelectCategory}
        onNavigate={setCurrentPage}
        currentPage={currentPage}
      />

      {/* Page Routing */}
      <main style={{ flexGrow: 1 }}>
        {currentPage === 'catalog' && (
          <CatalogPage
            activeCategory={activeCategory}
            onSelectCategory={handleSelectCategory}
          />
        )}

        {currentPage === 'profile' && (
          <ProfilePage onViewInvoice={(order) => setActiveInvoiceOrder(order)} />
        )}

        {currentPage === 'admin' && <AdminDashboardPage />}
      </main>

      {/* Global Drawers & Modals */}
      <CartDrawer onOrderCreated={(order) => setActiveInvoiceOrder(order)} />

      {activeInvoiceOrder && (
        <OrderInvoiceModal
          orderData={activeInvoiceOrder}
          onClose={() => setActiveInvoiceOrder(null)}
        />
      )}

      <AuthModals />

      {/* Global Footer */}
      <Footer />
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <CartProvider>
        <AppContent />
      </CartProvider>
    </AuthProvider>
  );
}
