import React, { useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { CartProvider } from './context/CartContext';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import CatalogPage from './pages/CatalogPage';
import ProfilePage from './pages/ProfilePage';
import AdminDashboardPage from './pages/AdminDashboardPage';
import CartDrawer from './components/CartDrawer';
import OrderInvoiceModal from './components/OrderInvoiceModal';
import AuthModals from './components/AuthModals';
import PullToRefresh from './components/PullToRefresh';
import { CheckCircle2, AlertCircle } from 'lucide-react';

function AppContent() {
  const { toast } = useAuth();
  const [currentPage, setCurrentPage] = useState('catalog'); // 'catalog' | 'profile' | 'admin'
  const [activeCategory, setActiveCategory] = useState('Roblox');
  const [activeInvoiceOrder, setActiveInvoiceOrder] = useState(null);

  const handleSelectCategory = (cat) => {
    setActiveCategory(cat);
    setCurrentPage('catalog');
  };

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
