import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import Logo from '../components/Logo';

export default function Header() {
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems = ['О клубе', 'Как это работает', 'Страховые компании', 'Поддержка'];

  return (
    <header className="sticky top-0 z-50 bg-white/80 backdrop-blur-md border-b border-gray-100">
      <div className="w-full max-w-7xl mx-auto px-4 h-14 flex items-center justify-between">
        {/* Logo */}
        <Logo height={28} />

        {/* Desktop nav */}
        <nav className="hidden md:flex items-center gap-6">
          {navItems.map((item) => (
            <button
              key={item}
              onClick={() => {
                const el = document.getElementById(item.toLowerCase().replace(/\s+/g, '-'));
                el?.scrollIntoView({ behavior: 'smooth' });
              }}
              className="text-sm text-gray-600 hover:text-blue-600 transition-colors"
            >
              {item}
            </button>
          ))}
        </nav>

        {/* Mobile menu */}
        <div className="flex items-center gap-2">
          <button
            className="md:hidden w-9 h-9 flex items-center justify-center text-gray-600"
            onClick={() => setMobileOpen(!mobileOpen)}
          >
            {mobileOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>

      {/* Mobile menu */}
      {mobileOpen && (
        <div className="md:hidden bg-white border-t border-gray-100 py-3 px-4">
          {navItems.map((item) => (
            <button
              key={item}
              className="block w-full text-left py-2.5 text-sm text-gray-700 hover:text-blue-600"
              onClick={() => {
                setMobileOpen(false);
                const el = document.getElementById(item.toLowerCase().replace(/\s+/g, '-'));
                el?.scrollIntoView({ behavior: 'smooth' });
              }}
            >
              {item}
            </button>
          ))}
        </div>
      )}
    </header>
  );
}
