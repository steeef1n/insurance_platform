import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router';
import Header from './sections/Header';
import NewHero from './sections/new/NewHero';
import LevelsStack from './sections/new/LevelsStack';
import BonusCalculator from './sections/new/BonusCalculator';
import ProductsSection from './sections/new/ProductsSection';
import PartnersSection from './sections/new/PartnersSection';
import NewFooter from './sections/new/NewFooter';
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

  // Main landing page — новый дизайн (светлый финтех + игровая подача бонусов)
  return (
    <div className="min-h-screen bg-[#F6F7FA] text-[#131722]">
      <Header onOpenAuth={() => openAuth('login')} />
      <main className="mx-auto w-full max-w-[1120px] px-4 pb-24 md:px-6 md:pb-10">
        <NewHero onOpenAuth={() => openAuth('login')} />
        <div className="grid items-start gap-2 md:grid-cols-2 md:gap-6">
          <LevelsStack />
          <BonusCalculator />
        </div>
        <ProductsSection />
        <PartnersSection />
        <NewFooter />
      </main>

      {/* Mobile sticky CTA */}
      <div className="fixed bottom-0 left-0 right-0 z-40 bg-[#F6F7FA]/90 p-3.5 pb-[calc(14px+env(safe-area-inset-bottom))] backdrop-blur-md md:hidden">
        <button
          onClick={() => openAuth('login')}
          className="h-[54px] w-full rounded-[18px] bg-gradient-to-r from-[#2D6BFF] to-[#00B3C6] text-[15px] font-extrabold text-white shadow-[0_10px_26px_rgba(0,179,198,0.4)] transition active:scale-[0.98]"
        >
          Войти в личный кабинет
        </button>
      </div>

      <ChatWidget />
      <AuthModal isOpen={authOpen} onClose={() => setAuthOpen(false)} initialMode={authMode} />
    </div>
  );
}
