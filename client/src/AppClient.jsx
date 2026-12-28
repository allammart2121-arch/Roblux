import React, { useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { CartProvider } from './context/CartContext';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import CatalogPage from './pages/CatalogPage';
import ProfilePage from './pages/ProfilePage';
import CartDrawer from './components/CartDrawer';
import OrderInvoiceModal from './components/OrderInvoiceModal';
import AuthModals from './components/AuthModals';
import InstallPwaBanner from './components/InstallPwaBanner';
import PullToRefresh from './components/PullToRefresh';
import { CheckCircle2, AlertCircle } from 'lucide-react';

function ClientContent() {
  const { toast } = useAuth();
  const [currentPage, setCurrentPage] = useState('catalog'); // 'catalog' | 'profile'
  const [activeCategory, setActiveCategory] = useState('Roblox');
  const [activeInvoiceOrder, setActiveInvoiceOrder] = useState(null);

  const handleSelectCategory = (cat) => {
    setActiveCategory(cat);
    setCurrentPage('catalog');
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
      <PullToRefresh />
      
      {/* PWA App Install Banner for Mobile Phones */}
      <InstallPwaBanner />

      {/* Toast Notification */}
      {toast && (
        <div className={`toast ${toast.type === 'error' ? 'toast-error' : 'toast-success'}`}>
          {toast.type === 'error' ? <AlertCircle size={20} /> : <CheckCircle2 size={20} />}
          <span>{toast.message}</span>
        </div>
      )}

      {/* Pure Customer Navbar */}
      <Navbar
        activeCategory={activeCategory}
        onSelectCategory={handleSelectCategory}
        onNavigate={setCurrentPage}
        currentPage={currentPage}
      />

      {/* Customer Page Routing */}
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
      </main>

      {/* Global Customer Drawers & Modals (No Wallet / Deposits) */}
      <CartDrawer onOrderCreated={(order) => setActiveInvoiceOrder(order)} />

      {activeInvoiceOrder && (
        <OrderInvoiceModal
          orderData={activeInvoiceOrder}
          onClose={() => setActiveInvoiceOrder(null)}
        />
      )}

      <AuthModals />

      <Footer />

    </div>
  );
}

export default function AppClient() {
  return (
    <AuthProvider>
      <CartProvider>
        <ClientContent />
      </CartProvider>
    </AuthProvider>
  );
}
