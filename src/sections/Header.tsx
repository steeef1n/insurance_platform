import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import Logo from '../components/Logo';

interface HeaderProps {
  onOpenAuth: () => void;
}

const NAV_ITEMS: { label: string; target: string }[] = [
  { label: 'Уровни', target: 'levels' },
  { label: 'Калькулятор', target: 'calc' },
  { label: 'Продукты', target: 'products' },
  { label: 'Бонусы', target: 'partners' },
];

export default function Header({ onOpenAuth }: HeaderProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const scrollTo = (target: string) => {
    setMobileOpen(false);
    document.getElementById(target)?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <header className="sticky top-0 z-50 border-b border-gray-100 bg-[#F6F7FA]/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 w-full max-w-[1120px] items-center gap-3 px-4 md:px-6">
        <Logo height={34} />
        <b className="text-[15px]">Страховой Клуб</b>

        {/* Desktop nav */}
        <nav className="ml-auto hidden items-center gap-7 md:flex">
          {NAV_ITEMS.map((item) => (
            <button
              key={item.target}
              onClick={() => scrollTo(item.target)}
              className="text-sm font-medium text-gray-600 transition-colors hover:text-[#2D6BFF]"
            >
              {item.label}
            </button>
          ))}
          <button
            onClick={onOpenAuth}
            className="ml-2 h-10 rounded-xl bg-[#2D6BFF] px-5 text-[13.5px] font-bold text-white transition hover:bg-[#2459db]"
          >
            Войти
          </button>
        </nav>

        {/* Mobile burger */}
        <button
          className="ml-auto flex h-10 w-10 items-center justify-center text-gray-600 md:hidden"
          onClick={() => setMobileOpen(!mobileOpen)}
          aria-label="Меню"
        >
          {mobileOpen ? <X size={21} /> : <Menu size={21} />}
        </button>
      </div>

      {/* Mobile menu */}
      {mobileOpen && (
        <div className="border-t border-gray-100 bg-white px-4 py-3 md:hidden">
          {NAV_ITEMS.map((item) => (
            <button
              key={item.target}
              className="block w-full py-2.5 text-left text-sm font-medium text-gray-700 hover:text-[#2D6BFF]"
              onClick={() => scrollTo(item.target)}
            >
              {item.label}
            </button>
          ))}
          <button
            onClick={() => { setMobileOpen(false); onOpenAuth(); }}
            className="mt-2 h-11 w-full rounded-xl bg-[#2D6BFF] text-sm font-bold text-white"
          >
            Войти
          </button>
        </div>
      )}
    </header>
  );
}
