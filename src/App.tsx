import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router';
import Header from './sections/Header';
import HeroSection from './sections/HeroSection';
import HowItWorksSection from './sections/HowItWorksSection';
import SpendBonusesSection from './sections/SpendBonusesSection';
import InsuranceCompaniesSection from './sections/InsuranceCompaniesSection';
import SupportSection from './sections/SupportSection';
import RegistrationSection from './sections/RegistrationSection';
import ServicesSection from './sections/ServicesSection';
import Footer from './sections/Footer';
import CabinetPage from './pages/cabinet/CabinetPage';
import ManagerPage from './pages/manager/ManagerPage';
import InviteAcceptPage from './pages/manager/InviteAcceptPage';
import AdminPage from './pages/admin/AdminPage';
import ChatWidget from './components/ChatWidget';
import AuthModal from './components/AuthModal';
import ProductDetailPage from './pages/services/ProductDetailPage';
import { useAuth } from './context/auth';

export default function App() {
  const { isAuthenticated, logout, accessToken } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [authOpen, setAuthOpen] = useState(false);
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');

  const openAuth = (mode: 'login' | 'register' = 'login') => {
    setAuthMode(mode);
    setAuthOpen(true);
  };

  // Admin workspace — isolated from the normal user session.
  if (location.pathname === '/admin') {
    if (isAuthenticated) {
      return (
        <main className="grid min-h-screen place-items-center bg-slate-950 px-4 text-white">
          <div className="text-center">
            <p className="text-7xl font-black text-blue-500">404</p>
            <h1 className="mt-4 text-xl font-bold">Страница не найдена</h1>
            <button onClick={() => navigate('/')} className="mt-6 h-11 rounded-xl bg-white px-5 text-sm font-semibold text-slate-950">В кабинет</button>
          </div>
        </main>
      );
    }
    return <AdminPage />;
  }

  const inviteRoute = location.pathname.match(/^\/invite\/([^/]+)\/?$/);
  if (inviteRoute) return <InviteAcceptPage token={inviteRoute[1]} />;

  // Manager workspace — standalone route, no landing chrome
  if (location.pathname === '/manager') {
    return <ManagerPage />;
  }

  const productRoute = location.pathname.match(/^\/services\/([^/]+)\/?$/);
  if (productRoute) {
    return (
      <>
        <ProductDetailPage
          productId={productRoute[1]}
          isAuthenticated={isAuthenticated}
          accessToken={accessToken}
          onOpenAuth={() => openAuth('login')}
          onBack={() => navigate('/')}
        />
        <AuthModal isOpen={authOpen} onClose={() => setAuthOpen(false)} initialMode={authMode} />
      </>
    );
  }

  // Authenticated — show personal cabinet (no chat widget)
  if (isAuthenticated) {
    return (
      <div className="min-h-screen bg-gray-100 flex justify-center">
        <div className="w-full max-w-[430px] sm:max-w-[640px] md:max-w-[768px] lg:max-w-[1024px] xl:max-w-[1280px] mx-auto bg-[#F5F7FA] shadow-2xl shadow-gray-200/50 relative">
          <CabinetPage onLogout={logout} />
        </div>
      </div>
    );
  }

  // Main landing page
  return (
    <div className="min-h-screen bg-gray-100 flex justify-center">
      <div className="w-full max-w-[430px] sm:max-w-[640px] md:max-w-[768px] lg:max-w-[1024px] xl:max-w-[1280px] mx-auto bg-white shadow-2xl shadow-gray-200/50 relative">
        <Header />
        <main>
          <HeroSection />

          {/* Entry button */}
          <div className="px-5 py-4 bg-mobile-gradient">
            <button
              onClick={() => openAuth('login')}
              className="w-full h-14 bg-gradient-to-r from-emerald-500 to-emerald-600 hover:from-emerald-600 hover:to-emerald-700 text-white text-base font-bold rounded-2xl shadow-lg transition-all active:scale-[0.98] flex items-center justify-center gap-2"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4" />
                <polyline points="10 17 15 12 10 7" />
                <line x1="15" y1="12" x2="3" y2="12" />
              </svg>
              Войти в личный кабинет
            </button>
            <p className="text-center text-xs text-gray-500 mt-2">Вход по номеру телефона и коду из SMS</p>
          </div>

          <ServicesSection />
          <HowItWorksSection onOpenAuth={() => openAuth('register')} />
          <SpendBonusesSection />
          <InsuranceCompaniesSection />
          <SupportSection />
          <RegistrationSection />
        </main>
        <Footer />
        <ChatWidget />
        <AuthModal isOpen={authOpen} onClose={() => setAuthOpen(false)} initialMode={authMode} />
      </div>
    </div>
  );
}
