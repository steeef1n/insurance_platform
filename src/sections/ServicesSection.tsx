import { ArrowUpRight } from 'lucide-react';
import { useNavigate } from 'react-router';
import { products } from '../data/products';

export default function ServicesSection() {
  const navigate = useNavigate();

  return (
    <section id="services" className="bg-white px-5 py-10 sm:px-8">
      <div className="mx-auto max-w-5xl">
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-blue-600">Страховые решения</p>
        <h2 className="mt-2 text-2xl font-bold text-gray-950 sm:text-3xl">Выберите продукт</h2>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-gray-500">
          Расчёты и оформление выполняет менеджер клуба. Откройте страницу продукта, чтобы узнать порядок работы и список документов.
        </p>

        <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {products.map((product) => (
            <button
              key={product.id}
              type="button"
              onClick={() => navigate(`/services/${product.id}`)}
              className="group min-h-36 rounded-2xl border border-gray-100 bg-gray-50 p-4 text-left transition hover:-translate-y-0.5 hover:border-blue-200 hover:bg-white hover:shadow-lg hover:shadow-blue-950/5"
            >
              <div className="flex items-start justify-between gap-3">
                <span className="text-2xl" aria-hidden="true">{product.icon}</span>
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-gray-500 shadow-sm transition group-hover:bg-blue-600 group-hover:text-white">
                  <ArrowUpRight size={17} />
                </span>
              </div>
              <h3 className="mt-4 font-bold text-gray-950">{product.title}</h3>
              <p className="mt-1 text-sm leading-5 text-gray-500">{product.shortDescription}</p>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
