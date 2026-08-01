import { useEffect, useState } from 'react';
import { Check, ChevronRight, Copy, Plus } from 'lucide-react';
import { api, type Accrual } from '../../api/client';
import { useAuth } from '../../context/auth';
import { products, type ProductId } from '../../data/products';
import type { CabinetTab } from './CabinetPage';

const PRODUCT_ICONS: Record<ProductId, { bg: string; stroke: string; path: React.ReactNode }> = {
  osago: { bg: 'bg-[#EAF0FF]', stroke: '#2D6BFF', path: <><path d="M4 15l1.6-4.8A2 2 0 0 1 7.5 8.7h9a2 2 0 0 1 1.9 1.5L20 15" /><rect x="3" y="15" width="18" height="4" rx="1.5" /><circle cx="7.5" cy="20.2" r="1.3" /><circle cx="16.5" cy="20.2" r="1.3" /></> },
  kasko: { bg: 'bg-[#E6F9F0]', stroke: '#00A86B', path: <><path d="M12 3l7 2.6v5.2c0 4.8-3 8.4-7 9.9-4-1.5-7-5.1-7-9.9V5.6L12 3z" /><path d="M9.2 12l2 2 3.8-3.8" /></> },
  property: { bg: 'bg-[#FFF4E0]', stroke: '#E89B0C', path: <><path d="M4 11l8-7 8 7" /><path d="M6 10v9.5h12V10" /><path d="M10 19.5v-5h4v5" /></> },
  personal: { bg: 'bg-[#FDEAF3]', stroke: '#E0447C', path: <path d="M12 20.5S4.5 16 3.2 11.4A4.8 4.8 0 0 1 12 7.4a4.8 4.8 0 0 1 8.8 4C19.5 16 12 20.5 12 20.5z" /> },
  pds: { bg: 'bg-[#F0EBFF]', stroke: '#6B4DFF', path: <><path d="M4 20V4" /><path d="M4 20h16" /><path d="M7.5 15.5l3.5-4.5 3 2.5 5-6.5" /></> },
  legal: { bg: 'bg-[#EEF1F6]', stroke: '#5B6472', path: <><rect x="5" y="4" width="14" height="16.5" rx="1.2" /><path d="M9 8h1.8M9 12h1.8M9 16h1.8M13.2 8H15M13.2 12H15M13.2 16H15" /></> },
};

const fmt = (v: string | number) => Number(v).toLocaleString('ru-RU');
const fmtDate = (iso: string) => new Date(iso).toLocaleDateString('ru-RU');

interface CabinetHomeProps {
  onNavigate: (tab: CabinetTab) => void;
}

/** Главная кабинета: баланс, реферальная ссылка, начисления, быстрые действия (создание заявки). */
export default function CabinetHome({ onNavigate }: CabinetHomeProps) {
  const { accessToken } = useAuth();
  const [balance, setBalance] = useState('0');
  const [pending, setPending] = useState('0');
  const [shown, setShown] = useState(0);
  const [referralLink, setReferralLink] = useState('');
  const [accruals, setAccruals] = useState<Accrual[]>([]);
  const [creating, setCreating] = useState<ProductId | null>(null);
  const [copied, setCopied] = useState(false);
  const [toast, setToast] = useState('');

  useEffect(() => {
    if (!accessToken) return;
    api.getBalance(accessToken).then((b) => { setBalance(b.balance); setPending(b.pending_balance); }).catch(() => undefined);
    api.getStructure(accessToken).then((s) => setReferralLink(s.referral_link)).catch(() => undefined);
    api.getAccruals(accessToken).then(setAccruals).catch(() => undefined);
  }, [accessToken]);

  // Count-up баланса
  useEffect(() => {
    const target = Number(balance);
    if (!target) { setShown(0); return; }
    const t0 = performance.now();
    let raf = 0;
    const tick = (t: number) => {
      const p = Math.min((t - t0) / 900, 1);
      setShown(Math.round(target * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [balance]);

  const notify = (text: string) => {
    setToast(text);
    window.setTimeout(() => setToast(''), 2600);
  };

  const copyReferral = async () => {
    try {
      await navigator.clipboard.writeText(referralLink);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      notify('Не удалось скопировать ссылку');
    }
  };

  const createApp = async (product: ProductId) => {
    if (!accessToken || creating) return;
    setCreating(product);
    try {
      await api.createApplication(product, accessToken);
      notify('Заявка создана — менеджер свяжется');
      onNavigate('applications');
    } catch {
      notify('Не удалось создать заявку');
    } finally {
      setCreating(null);
    }
  };

  return (
    <div className="space-y-4 px-4 py-5 md:grid md:grid-cols-[340px_1fr] md:items-start md:gap-5 md:space-y-0">
      {/* Левая колонка: баланс + реферальная ссылка */}
      <div className="space-y-3">
        <section className="rounded-[24px] bg-gradient-to-br from-[#2D6BFF] to-[#00B3C6] p-6 text-white shadow-[0_18px_40px_rgba(0,179,198,0.3)]">
          <p className="text-[11px] font-semibold uppercase tracking-wider opacity-80">Доступно бонусов</p>
          <p className="mt-1 text-[42px] font-black leading-none tracking-tight">{fmt(shown)}</p>
          <div className="mt-3 flex items-center justify-between rounded-xl bg-white/15 px-3.5 py-2.5 text-[12.5px]">
            <span className="opacity-90">Ожидает начисления</span>
            <b>+{fmt(pending)}</b>
          </div>
          <div className="mt-4 flex gap-2.5">
            <button
              onClick={() => onNavigate('certificates')}
              className="h-11 flex-1 rounded-xl bg-white text-[13.5px] font-extrabold text-[#2D6BFF] transition hover:-translate-y-0.5"
            >
              Обменять
            </button>
            <a
              href="#quick-actions"
              className="grid h-11 flex-1 place-items-center rounded-xl border border-white/40 text-[13.5px] font-bold text-white transition hover:bg-white/10"
            >
              Оформить полис
            </a>
          </div>
        </section>

        {referralLink && (
          <div className="flex items-center gap-2.5 rounded-2xl bg-white p-2.5 pl-4 shadow-[0_1px_3px_rgba(16,24,40,0.06)]">
            <span className="min-w-0 flex-1 truncate text-[12.5px] font-semibold text-[#2D6BFF]">{referralLink}</span>
            <button
              onClick={copyReferral}
              className="flex h-10 shrink-0 items-center gap-1.5 rounded-xl bg-[#EAF0FF] px-3.5 text-xs font-bold text-[#2D6BFF] transition hover:bg-[#dce7ff]"
            >
              {copied ? <Check size={14} /> : <Copy size={14} />}
              {copied ? 'Скопировано' : 'Копировать'}
            </button>
          </div>
        )}
      </div>

      {/* Правая колонка: начисления + быстрые действия */}
      <div className="space-y-4">
        <section>
          <h3 className="mb-2.5 px-1 text-[15px] font-extrabold">Последние начисления</h3>
          <div className="rounded-2xl bg-white px-4 shadow-[0_1px_3px_rgba(16,24,40,0.06)]">
            {accruals.length === 0 ? (
              <p className="py-6 text-center text-xs text-gray-400">
                Начислений пока нет — они появятся после первых полисов в вашей сети
              </p>
            ) : (
              accruals.slice(0, 5).map((a) => (
                <div key={a.id} className="flex items-center gap-3.5 border-b border-gray-50 py-3 last:border-0">
                  <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${a.status === 'credited' ? 'bg-[#E6F9F0]' : 'bg-[#FFF4E0]'}`}>
                    {a.status === 'credited' ? <Plus size={16} className="text-[#00A86B]" /> : <Copy size={14} className="text-[#E89B0C]" />}
                  </span>
                  <span className="min-w-0 flex-1">
                    <b className="block text-sm">{a.level} уровень · {a.percent}%</b>
                    <span className="text-xs text-gray-400">{fmtDate(a.created_at)}</span>
                  </span>
                  <span className={`text-[15px] font-extrabold ${a.status === 'credited' ? 'text-[#00A86B]' : 'text-[#E89B0C]'}`}>
                    +{fmt(a.amount)}
                    <small className="block text-right text-[10px] font-medium text-gray-400">
                      {a.status === 'credited' ? 'начислено' : 'ожидает'}
                    </small>
                  </span>
                </div>
              ))
            )}
          </div>
        </section>

        <section id="quick-actions">
          <h3 className="mb-2.5 px-1 text-[15px] font-extrabold">Быстрые действия — новая заявка</h3>
          <div className="grid grid-cols-2 gap-2.5 md:grid-cols-3">
            {products.map((product) => {
              const icon = PRODUCT_ICONS[product.id];
              return (
                <button
                  key={product.id}
                  onClick={() => createApp(product.id)}
                  disabled={creating !== null}
                  className="relative flex items-center gap-3 rounded-[18px] bg-white p-3.5 text-left shadow-[0_1px_3px_rgba(16,24,40,0.06)] transition hover:-translate-y-0.5 disabled:opacity-60"
                >
                  <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-[14px] ${icon.bg}`}>
                    <svg viewBox="0 0 24 24" className="h-[21px] w-[21px]" fill="none" stroke={icon.stroke} strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                      {icon.path}
                    </svg>
                  </span>
                  <span>
                    <b className="block text-sm">{product.title}</b>
                    <span className="mt-0.5 block text-[11px] text-gray-500">{product.shortDescription}</span>
                  </span>
                  <span className="absolute right-2.5 top-2.5 grid h-[22px] w-[22px] place-items-center rounded-full bg-[#EAF0FF] text-sm font-extrabold text-[#2D6BFF]">
                    {creating === product.id ? '…' : '+'}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        <section>
          <h3 className="mb-2.5 px-1 text-[15px] font-extrabold">Сертификаты</h3>
          <button
            onClick={() => onNavigate('certificates')}
            className="flex w-full items-center gap-3.5 rounded-2xl bg-white p-4 text-left shadow-[0_1px_3px_rgba(16,24,40,0.06)] transition hover:-translate-y-0.5"
          >
            <span className="grid h-11 w-11 place-items-center rounded-[14px] bg-[#F0EBFF]">
              <svg viewBox="0 0 24 24" className="h-[21px] w-[21px]" fill="none" stroke="#6B4DFF" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                <rect x="4" y="9" width="16" height="11" rx="1.5" /><path d="M12 9v11M4 13.5h16M12 9s-3.5.2-4.5-1.5C6.7 6 8 4.5 9.5 5c1.7.6 2.5 4 2.5 4zm0 0s3.5.2 4.5-1.5c.8-1.5-.5-3-2-2.5-1.7.6-2.5 4-2.5 4z" />
              </svg>
            </span>
            <span className="flex-1">
              <b className="block text-sm">Обменять бонусы</b>
              <span className="text-xs text-gray-500">Ozon · WB · Магнит · Пятёрочка</span>
            </span>
            <ChevronRight size={18} className="text-gray-300" />
          </button>
        </section>
      </div>

      {/* Тост */}
      {toast && (
        <div className="fixed bottom-24 left-1/2 z-50 -translate-x-1/2 rounded-xl bg-[#131722] px-4 py-2.5 text-[12.5px] font-medium text-white shadow-lg">
          {toast}
        </div>
      )}
    </div>
  );
}
