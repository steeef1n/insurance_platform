import { useNavigate } from 'react-router';
import type { ReactNode } from 'react';
import { products, type ProductId } from '../../data/products';

const ICONS: Record<ProductId, { bg: string; stroke: string; path: ReactNode }> = {
  osago: { bg: 'bg-[#EAF0FF]', stroke: '#2D6BFF', path: <><path d="M4 15l1.6-4.8A2 2 0 0 1 7.5 8.7h9a2 2 0 0 1 1.9 1.5L20 15" /><rect x="3" y="15" width="18" height="4" rx="1.5" /><circle cx="7.5" cy="20.2" r="1.3" /><circle cx="16.5" cy="20.2" r="1.3" /></> },
  kasko: { bg: 'bg-[#E6F9F0]', stroke: '#00A86B', path: <><path d="M12 3l7 2.6v5.2c0 4.8-3 8.4-7 9.9-4-1.5-7-5.1-7-9.9V5.6L12 3z" /><path d="M9.2 12l2 2 3.8-3.8" /></> },
  property: { bg: 'bg-[#FFF4E0]', stroke: '#E89B0C', path: <><path d="M4 11l8-7 8 7" /><path d="M6 10v9.5h12V10" /><path d="M10 19.5v-5h4v5" /></> },
  personal: { bg: 'bg-[#FDEAF3]', stroke: '#E0447C', path: <path d="M12 20.5S4.5 16 3.2 11.4A4.8 4.8 0 0 1 12 7.4a4.8 4.8 0 0 1 8.8 4C19.5 16 12 20.5 12 20.5z" /> },
  pds: { bg: 'bg-[#F0EBFF]', stroke: '#6B4DFF', path: <><path d="M4 20V4" /><path d="M4 20h16" /><path d="M7.5 15.5l3.5-4.5 3 2.5 5-6.5" /></> },
  legal: { bg: 'bg-[#EEF1F6]', stroke: '#5B6472', path: <><rect x="5" y="4" width="14" height="16.5" rx="1.2" /><path d="M9 8h1.8M9 12h1.8M9 16h1.8M13.2 8H15M13.2 12H15M13.2 16H15" /></> },
};

const PRICE_HINT: Partial<Record<ProductId, string>> = {
  osago: 'от 4 120 ₽ / год',
  kasko: 'от 21 300 ₽ / год',
};

/** Продукты нового дизайна: карточки-строки с SVG-иконками. */
export default function ProductsSection() {
  const navigate = useNavigate();

  return (
    <section id="products">
      <h2 className="px-1 pt-7 text-[17px] font-extrabold md:pt-11 md:text-2xl">
        Продукты
        <small className="mt-1 block text-xs font-medium text-gray-500 md:text-[13.5px]">
          Полисы от РЕСО, Ингосстрах, СОГАЗ и ВСК
        </small>
      </h2>
      <div className="mt-3 grid gap-2.5 md:grid-cols-3 md:gap-3.5">
        {products.map((product) => {
          const icon = ICONS[product.id];
          return (
            <button
              key={product.id}
              onClick={() => navigate(`/services/${product.id}`)}
              className="flex items-center gap-3.5 rounded-[18px] bg-white px-4 py-3.5 text-left shadow-[0_1px_3px_rgba(16,24,40,0.06)] transition hover:-translate-y-0.5"
            >
              <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-[14px] ${icon.bg}`}>
                <svg viewBox="0 0 24 24" className="h-[21px] w-[21px]" fill="none" stroke={icon.stroke} strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                  {icon.path}
                </svg>
              </span>
              <span>
                <b className="block text-[14.5px]">{product.title}</b>
                <span className="mt-0.5 block text-xs text-gray-500">
                  {PRICE_HINT[product.id] ?? product.shortDescription}
                </span>
              </span>
              <span className="ml-auto text-lg text-gray-300">›</span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
