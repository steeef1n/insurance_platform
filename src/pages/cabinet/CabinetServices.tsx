import { Car, Home, Heart, Wallet, ChevronRight, Landmark, Scale } from 'lucide-react';
import { useNavigate } from 'react-router';

interface ServiceItem {
  id: string;
  product: string | null;
  label: string;
  description: string;
  icon: React.ElementType;
  iconColor: string;
  iconBg: string;
}

const services: ServiceItem[] = [
  { id: 'osago', product: 'osago', label: 'ОСАГО', description: 'Оформить заявку на ОСАГО', icon: Car, iconColor: 'text-blue-500', iconBg: 'bg-blue-50' },
  { id: 'kasko', product: 'kasko', label: 'КАСКО', description: 'Оформить заявку на КАСКО', icon: Car, iconColor: 'text-indigo-500', iconBg: 'bg-indigo-50' },
  { id: 'personal', product: 'personal', label: 'Страхование жизни', description: 'Оформить страхование жизни', icon: Heart, iconColor: 'text-rose-500', iconBg: 'bg-rose-50' },
  { id: 'property', product: 'property', label: 'Страхование имущества', description: 'Застраховать квартиру или дом', icon: Home, iconColor: 'text-emerald-500', iconBg: 'bg-emerald-50' },
  { id: 'pds', product: 'pds', label: 'ПДС', description: 'Пенсионные накопления', icon: Landmark, iconColor: 'text-violet-500', iconBg: 'bg-violet-50' },
  { id: 'legal', product: 'legal', label: 'Юридические лица', description: 'Страхование для юридических лиц', icon: Scale, iconColor: 'text-cyan-500', iconBg: 'bg-cyan-50' },
  { id: 'withdraw', product: null, label: 'Вывод бонусов', description: 'Обменять бонусы на подарочные сертификаты', icon: Wallet, iconColor: 'text-amber-500', iconBg: 'bg-amber-50' },
];

interface CabinetServicesProps {
  onNavigateToCertificates: () => void;
}

export default function CabinetServices({ onNavigateToCertificates }: CabinetServicesProps) {
  const navigate = useNavigate();

  const handleClick = (service: ServiceItem) => {
    if (service.product === null) {
      onNavigateToCertificates();
      return;
    }
    navigate(`/services/${service.product}`);
  };

  return (
    <div className="px-4 py-5 space-y-3">
      <h2 className="text-lg font-bold text-gray-900 mb-4">Услуги</h2>
      <p className="text-sm text-gray-500 mb-4">Выберите услугу, чтобы узнать подробности и начать оформление</p>

      {services.map((service) => (
        <button
          key={service.id}
          onClick={() => handleClick(service)}
          className="w-full bg-white rounded-2xl p-4 shadow-sm flex items-center gap-4 text-left hover:bg-gray-50 transition-colors"
        >
          <div className={`w-12 h-12 rounded-xl ${service.iconBg} flex items-center justify-center flex-shrink-0`}>
            <service.icon size={22} className={service.iconColor} />
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-sm font-semibold text-gray-900">{service.label}</div>
            <div className="text-xs text-gray-500 mt-0.5">{service.description}</div>
          </div>
          <ChevronRight size={18} className="text-gray-300 flex-shrink-0" />
        </button>
      ))}
    </div>
  );
}
