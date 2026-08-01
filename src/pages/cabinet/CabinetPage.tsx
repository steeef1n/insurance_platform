import { useEffect, useState } from 'react';
import { LayoutDashboard, FileText, Coins, MessageSquare, LogOut, Menu, X, Briefcase, UserRound, Gift } from 'lucide-react';
import CabinetHome from './CabinetHome';
import CabinetApplications from './CabinetApplications';
import CabinetBonuses from './CabinetBonuses';
import CabinetChat from './CabinetChat';
import CabinetServices from './CabinetServices';
import CabinetStructure from './CabinetStructure';
import CabinetProfile from './CabinetProfile';
import CabinetCertificates from './CabinetCertificates';
import { useAuth } from '../../context/auth';
import { api } from '../../api/client';
import Logo from '../../components/Logo';

export type CabinetTab = 'home' | 'services' | 'structure' | 'applications' | 'bonuses' | 'chat' | 'profile' | 'certificates';

interface MenuItem {
  id: CabinetTab;
  label: string;
  icon: React.ElementType;
}

const bottomNavItems: { id: CabinetTab; label: string; icon: React.ElementType }[] = [
  { id: 'home', label: 'Главная', icon: LayoutDashboard },
  { id: 'services', label: 'Услуги', icon: Briefcase },
  { id: 'applications', label: 'Заявки', icon: FileText },
  { id: 'bonuses', label: 'Бонусы', icon: Coins },
  { id: 'chat', label: 'Чаты', icon: MessageSquare },
];

const sideMenuItems: MenuItem[] = [
  { id: 'home', label: 'Главная', icon: LayoutDashboard },
  { id: 'structure', label: 'Структура', icon: Briefcase },
  { id: 'applications', label: 'Заявки', icon: FileText },
  { id: 'bonuses', label: 'Бонусы', icon: Coins },
  { id: 'chat', label: 'Чаты', icon: MessageSquare },
  { id: 'certificates', label: 'Сертификаты', icon: Gift },
  { id: 'profile', label: 'Профиль', icon: UserRound },
];

interface CabinetPageProps {
  onLogout: () => void;
}

export default function CabinetPage({ onLogout }: CabinetPageProps) {
  const { user, accessToken } = useAuth();
  const [activeTab, setActiveTab] = useState<CabinetTab>('home');
  const [menuOpen, setMenuOpen] = useState(false);
  const [chatType, setChatType] = useState<'main' | 'bonus'>('main');
  const [unreadTotal, setUnreadTotal] = useState(0);

  useEffect(() => {
    if (!accessToken) return;
    let active = true;
    const loadUnread = () => {
      api.listChats(accessToken)
        .then((chats) => {
          if (active) setUnreadTotal(chats.reduce((total, chat) => total + chat.unread_count, 0));
        })
        .catch(() => undefined);
    };
    const initialLoad = window.setTimeout(loadUnread, 0);
    const timer = window.setInterval(loadUnread, 8000);
    return () => {
      active = false;
      window.clearTimeout(initialLoad);
      window.clearInterval(timer);
    };
  }, [accessToken]);

  const userInitials = [user?.first_name?.[0], user?.last_name?.[0]]
    .filter(Boolean).join('').toUpperCase() || '??';
  const consentDate = (value: string | null | undefined) => (
    value ? `Принято ${new Date(value).toLocaleDateString('ru-RU')}` : 'Не зафиксировано'
  );

  const handleNavigateToChat = (type: 'main' | 'bonus') => {
    setChatType(type);
    setActiveTab('chat');
  };

  const renderContent = () => {
    switch (activeTab) {
      case 'home': return <CabinetHome onNavigate={setActiveTab} />;
      case 'services': return <CabinetServices onNavigateToCertificates={() => setActiveTab('certificates')} />;
      case 'structure': return <CabinetStructure />;
      case 'applications': return <CabinetApplications />;
      case 'bonuses': return <CabinetBonuses />;
      case 'chat': return <CabinetChat initialChatType={chatType} />;
      case 'certificates': return <CabinetCertificates onNavigateToChat={() => handleNavigateToChat('bonus')} />;
      case 'profile': return <CabinetProfile />;
      default: return <CabinetHome onNavigate={setActiveTab} />;
    }
  };

  return (
    <div className="min-h-screen bg-[#F6F7FA]">
      {/* Header */}
      <header className="bg-white/90 backdrop-blur border-b border-gray-100 sticky top-0 z-40">
        <div className="mx-auto flex h-14 w-full max-w-[1120px] items-center gap-3 px-4">
          <button
            onClick={() => setMenuOpen(true)}
            className="-ml-2 flex h-10 w-10 items-center justify-center"
          >
            <Menu size={22} className="text-gray-700" />
          </button>
          <div className="flex items-center gap-2">
            <Logo height={28} />
            <b className="text-[14px]">Страховой Клуб</b>
          </div>
          {/* Десктоп-навигация */}
          <nav className="ml-4 hidden items-center gap-0.5 md:flex">
            {sideMenuItems.filter((i) => i.id !== 'profile' && i.id !== 'certificates').map((item) => (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`rounded-lg px-3 py-2 text-[13.5px] font-medium transition-colors ${
                  activeTab === item.id ? 'bg-[#EAF0FF] font-semibold text-[#2D6BFF]' : 'text-gray-500 hover:bg-gray-100'
                }`}
              >
                {item.label}
                {item.id === 'chat' && unreadTotal > 0 && (
                  <span className="ml-1.5 rounded-full bg-red-500 px-1.5 py-0.5 text-[9px] font-bold text-white">
                    {unreadTotal > 99 ? '99+' : unreadTotal}
                  </span>
                )}
              </button>
            ))}
          </nav>
          <div className="ml-auto flex h-8 w-8 items-center justify-center rounded-full bg-[#EAF0FF]">
            <span className="text-xs font-bold text-[#2D6BFF]">{userInitials}</span>
          </div>
        </div>
      </header>

      {/* Content */}
      <main className="mx-auto w-full max-w-[1120px]">
        {renderContent()}
      </main>

      {/* Side Menu Overlay */}
      {menuOpen && (
        <div className="fixed inset-0 z-50">
          <div className="absolute inset-0 bg-black/30" onClick={() => setMenuOpen(false)} />
          <div className="absolute left-0 top-0 bottom-0 w-[280px] bg-white shadow-xl">
            {/* Menu Header */}
            <div className="flex h-14 items-center justify-between border-b border-gray-100 px-4">
              <button onClick={() => setMenuOpen(false)} className="w-10 h-10 flex items-center justify-center -ml-2">
                <X size={22} className="text-gray-700" />
              </button>
              <div className="flex items-center gap-2">
                <Logo height={24} />
                <b className="text-[13px]">Страховой Клуб</b>
              </div>
              <div className="w-10" />
            </div>

            {/* Menu Items */}
            <nav className="py-2">
              {sideMenuItems.map((item) => (
                <button
                  key={item.id}
                  onClick={() => {
                    setMenuOpen(false);
                    setActiveTab(item.id);
                  }}
                  className={`w-full flex items-center gap-4 px-5 py-3.5 text-left transition-colors ${
                    activeTab === item.id ? 'bg-[#EAF0FF] text-[#2D6BFF]' : 'text-gray-700 hover:bg-gray-50'
                  }`}
                >
                  <item.icon size={20} />
                  <span className="text-[15px]">{item.label}</span>
                  {item.id === 'chat' && unreadTotal > 0 && (
                    <span className="ml-auto min-w-5 rounded-full bg-red-500 px-1.5 py-0.5 text-center text-[10px] font-bold text-white">
                      {unreadTotal > 99 ? '99+' : unreadTotal}
                    </span>
                  )}
                </button>
              ))}

              <div className="border-t border-gray-100 mt-2 pt-2">
                <button
                  onClick={() => {
                    setMenuOpen(false);
                    onLogout();
                  }}
                  className="w-full flex items-center gap-4 px-5 py-3.5 text-left text-gray-700 hover:bg-gray-50 transition-colors"
                >
                  <LogOut size={20} />
                  <span className="text-[15px]">Выйти</span>
                </button>
              </div>
            </nav>

            {/* Programs */}
            <div className="px-4 py-3 border-t border-gray-100">
              <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">Программы</h3>
              <div className="space-y-2">
                <div className="flex items-center justify-between bg-gray-50 rounded-xl px-4 py-3">
                  <span className="text-sm text-gray-700">Обработка персональных данных</span>
                  <span className={`text-xs font-medium text-right ${user?.personal_data_consent_at ? 'text-emerald-500' : 'text-red-500'}`}>
                    {consentDate(user?.personal_data_consent_at)}
                  </span>
                </div>
                <div className="flex items-center justify-between bg-gray-50 rounded-xl px-4 py-3">
                  <span className="text-sm text-gray-700">Правила бонусной программы</span>
                  <span className={`text-xs font-medium text-right ${user?.bonus_program_consent_at ? 'text-emerald-500' : 'text-red-500'}`}>
                    {consentDate(user?.bonus_program_consent_at)}
                  </span>
                </div>
              </div>
            </div>

          </div>
        </div>
      )}

      {/* Bottom Tab Bar */}
      <nav className="fixed bottom-0 left-0 right-0 z-40 border-t border-gray-100 bg-white/95 backdrop-blur md:hidden">
        <div className="flex items-center justify-around h-16">
          {bottomNavItems.map((item) => (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`flex flex-col items-center gap-1 py-1 px-2 transition-colors ${
                activeTab === item.id ? 'text-[#2D6BFF]' : 'text-gray-400'
              }`}
            >
              <span className="relative">
                <item.icon size={20} strokeWidth={activeTab === item.id ? 2.5 : 1.5} />
                {item.id === 'chat' && unreadTotal > 0 && (
                  <span className="absolute -right-3 -top-2 min-w-4 rounded-full bg-red-500 px-1 text-[9px] font-bold leading-4 text-white">
                    {unreadTotal > 99 ? '99+' : unreadTotal}
                  </span>
                )}
              </span>
              <span className="text-[10px] font-medium">{item.label}</span>
            </button>
          ))}
        </div>
      </nav>

      {/* Bottom padding for tab bar */}
      <div className="h-16 md:hidden" />
    </div>
  );
}
