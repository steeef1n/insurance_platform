import { useState } from 'react';
import { ArrowRight, ChevronLeft, Clock3, Coins, FileText, HelpCircle } from 'lucide-react';
import { api, type Application } from '../../api/client';
import ChatView from '../../components/ChatView';
import { productById, type ProductId } from '../../data/products';

interface ProductDetailPageProps {
  productId: string;
  isAuthenticated: boolean;
  accessToken: string | null;
  onOpenAuth: () => void;
  onBack: () => void;
}

export default function ProductDetailPage({
  productId,
  isAuthenticated,
  accessToken,
  onOpenAuth,
  onBack,
}: ProductDetailPageProps) {
  const product = productById.get(productId as ProductId);
  const [application, setApplication] = useState<Application | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!product) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center bg-gray-50 px-5 text-center">
        <p className="text-sm font-semibold text-blue-600">404</p>
        <h1 className="mt-2 text-2xl font-bold text-gray-950">Услуга не найдена</h1>
        <button type="button" onClick={onBack} className="mt-5 min-h-11 rounded-xl bg-blue-600 px-5 font-semibold text-white">Вернуться</button>
      </main>
    );
  }

  if (application?.chat_id && accessToken) {
    return (
      <div className="min-h-screen bg-gray-50 p-3 sm:p-6">
        <div className="mx-auto min-h-[calc(100vh-1.5rem)] max-w-4xl overflow-hidden rounded-3xl bg-white shadow-xl shadow-gray-950/5 sm:min-h-[calc(100vh-3rem)]">
          <ChatView
            chatId={application.chat_id}
            title={`${product.title} · заявка`}
            accessToken={accessToken}
            onBack={() => setApplication(null)}
          />
        </div>
      </div>
    );
  }

  const handleApply = async () => {
    if (!isAuthenticated || !accessToken) {
      onOpenAuth();
      return;
    }
    if (submitting) return;
    setSubmitting(true);
    setError(null);
    try {
      const created = await api.createApplication(product.id, accessToken);
      if (!created.chat_id) throw new Error('Для заявки не создан чат');
      setApplication(created);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Не удалось создать заявку');
    } finally {
      setSubmitting(false);
    }
  };

  const faqs = [
    {
      question: `Как рассчитывается стоимость ${product.title}?`,
      answer: 'Менеджер проверит данные и документы, затем подготовит индивидуальный расчёт по актуальным условиям страховых компаний.',
    },
    {
      question: 'Сколько занимает оформление?',
      answer: 'Срок зависит от продукта, комплекта документов и выбранной компании. Менеджер сообщит срок после первичной проверки заявки.',
    },
    {
      question: 'Как передать документы?',
      answer: 'После создания заявки откроется защищённый чат. В нём можно отправлять изображения и PDF-файлы и получать ответы менеджера.',
    },
  ];

  return (
    <div className="min-h-screen bg-[#f4f7fb] text-gray-950">
      <header className="sticky top-0 z-20 border-b border-gray-100 bg-white/95 px-4 py-3 backdrop-blur sm:px-8">
        <div className="mx-auto flex max-w-5xl items-center justify-between">
          <button type="button" onClick={onBack} className="flex min-h-11 items-center gap-1 rounded-xl px-2 text-sm font-semibold text-gray-700 hover:bg-gray-100">
            <ChevronLeft size={19} /> Назад
          </button>
          <span className="text-sm font-bold tracking-tight">ПЕРВЫЙ СТРАХОВОЙ КЛУБ</span>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-5 sm:px-8 sm:py-10">
        <section className={`overflow-hidden rounded-3xl bg-gradient-to-br ${product.accent} p-6 text-white shadow-xl shadow-blue-950/10 sm:p-10`}>
          <div className="max-w-2xl">
            <span className="text-4xl" aria-hidden="true">{product.icon}</span>
            <p className="mt-6 text-xs font-bold uppercase tracking-[0.18em] text-white/70">Страховой продукт</p>
            <h1 className="mt-2 text-3xl font-bold sm:text-5xl">{product.title}</h1>
            <p className="mt-4 max-w-xl text-base leading-7 text-white/85 sm:text-lg">{product.description}</p>
            <button
              type="button"
              onClick={handleApply}
              disabled={submitting}
              className="mt-7 flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-white px-6 font-bold text-blue-700 shadow-lg transition hover:-translate-y-0.5 disabled:opacity-60"
            >
              {submitting ? 'Создаём заявку…' : 'Оставить заявку'} <ArrowRight size={18} />
            </button>
            {!isAuthenticated && <p className="mt-3 text-xs text-white/70">Для отправки заявки войдите в личный кабинет.</p>}
          </div>
        </section>

        {error && <p role="alert" className="mt-4 rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}

        <div className="mt-5 grid gap-5 lg:grid-cols-2">
          <section className="rounded-3xl bg-white p-5 shadow-sm sm:p-6">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-blue-50 text-blue-600"><FileText size={20} /></span>
              <h2 className="text-lg font-bold">Необходимые документы</h2>
            </div>
            <ul className="mt-5 space-y-3">
              {product.documents.map((document) => (
                <li key={document} className="flex gap-3 text-sm leading-6 text-gray-600">
                  <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-blue-500" /> {document}
                </li>
              ))}
            </ul>
          </section>

          <section className="space-y-4">
            <div className="rounded-3xl bg-white p-5 shadow-sm sm:p-6">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-amber-50 text-amber-600"><Clock3 size={20} /></span>
                <h2 className="text-lg font-bold">Сроки и стоимость</h2>
              </div>
              <p className="mt-4 text-sm leading-6 text-gray-600">Расчёт выполняется вручную. Точную стоимость и срок менеджер сообщит в чате после проверки данных и документов.</p>
            </div>
            <div className="rounded-3xl bg-white p-5 shadow-sm sm:p-6">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600"><Coins size={20} /></span>
                <h2 className="text-lg font-bold">Бонусы клуба</h2>
              </div>
              <p className="mt-4 text-sm leading-6 text-gray-600">После оформления полиса бонусы рассчитываются от его стоимости по правилам программы. Сначала они отображаются как ожидаемые, затем становятся доступны после установленной задержки.</p>
            </div>
          </section>
        </div>

        <section className="mt-5 rounded-3xl bg-white p-5 shadow-sm sm:p-6">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-violet-50 text-violet-600"><HelpCircle size={20} /></span>
            <h2 className="text-lg font-bold">Частые вопросы</h2>
          </div>
          <div className="mt-5 divide-y divide-gray-100">
            {faqs.map((faq) => (
              <details key={faq.question} className="group py-4 first:pt-0 last:pb-0">
                <summary className="cursor-pointer list-none pr-6 text-sm font-semibold text-gray-900">{faq.question}</summary>
                <p className="mt-2 text-sm leading-6 text-gray-600">{faq.answer}</p>
              </details>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
