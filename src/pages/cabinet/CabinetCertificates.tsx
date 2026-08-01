import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Download, Gift, MessageSquare, WalletCards } from 'lucide-react';
import { api, ApiError, type Certificate, type Partner } from '../../api/client';
import { useAuth } from '../../context/auth';

const statusLabels: Record<string, string> = {
  new: 'Новая',
  confirming: 'Подтверждение',
  in_progress: 'В работе',
  completed: 'Готов',
  cancelled: 'Отменена',
};

const statusStyles: Record<string, string> = {
  new: 'bg-blue-50 text-blue-700',
  confirming: 'bg-amber-50 text-amber-700',
  in_progress: 'bg-violet-50 text-violet-700',
  completed: 'bg-emerald-50 text-emerald-700',
  cancelled: 'bg-red-50 text-red-700',
};

const formatBonuses = (value: string | number) =>
  new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 2 }).format(Number(value));

interface CabinetCertificatesProps {
  onNavigateToChat: () => void;
}

export default function CabinetCertificates({ onNavigateToChat }: CabinetCertificatesProps) {
  const { accessToken } = useAuth();
  const [partners, setPartners] = useState<Partner[]>([]);
  const [certificates, setCertificates] = useState<Certificate[]>([]);
  const [balance, setBalance] = useState('0');
  const [partnerId, setPartnerId] = useState('');
  const [amount, setAmount] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  useEffect(() => {
    if (!accessToken) return;
    let active = true;
    Promise.all([
      api.listPartners(accessToken),
      api.listCertificates(accessToken),
      api.getBalance(accessToken),
    ])
      .then(([partnerItems, certificateItems, balanceInfo]) => {
        if (!active) return;
        setPartners(partnerItems);
        setCertificates(certificateItems);
        setBalance(balanceInfo.balance);
        if (partnerItems.length > 0) setPartnerId(String(partnerItems[0].id));
      })
      .catch(() => {
        if (active) setError('Не удалось загрузить сертификаты. Попробуйте ещё раз.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [accessToken]);

  const selectedPartner = useMemo(
    () => partners.find((partner) => partner.id === Number(partnerId)) ?? null,
    [partners, partnerId],
  );
  const partnerById = useMemo(
    () => new Map(partners.map((partner) => [partner.id, partner])),
    [partners],
  );

  const amountValue = Number(amount);
  const minAmount = Number(selectedPartner?.min_exchange ?? 0);
  const maxAmount = selectedPartner?.max_exchange ? Number(selectedPartner.max_exchange) : null;
  const hasEnoughBalance = amountValue <= Number(balance);
  const amountIsValid = Boolean(
    selectedPartner
      && amountValue > 0
      && amountValue >= minAmount
      && (maxAmount === null || amountValue <= maxAmount)
      && hasEnoughBalance,
  );

  const explainApiError = (requestError: unknown) => {
    if (!(requestError instanceof ApiError)) return 'Не удалось создать заявку';
    if (requestError.message.includes('insufficient balance')) return 'Недостаточно бонусов для этой суммы';
    if (requestError.message.includes('below partner minimum')) return 'Сумма ниже минимальной для партнёра';
    if (requestError.message.includes('above partner maximum')) return 'Сумма выше максимальной для партнёра';
    return requestError.message;
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!accessToken || !selectedPartner || !amountIsValid || submitting) return;
    setSubmitting(true);
    setError(null);
    setSuccess(null);
    try {
      const certificate = await api.createCertificate(selectedPartner.id, amount, accessToken);
      setCertificates((items) => [certificate, ...items]);
      const nextBalance = await api.getBalance(accessToken);
      setBalance(nextBalance.balance);
      setAmount('');
      setSuccess('Заявка создана. Менеджер свяжется с вами в бонусном чате.');
    } catch (requestError) {
      setError(explainApiError(requestError));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDownload = async (certificate: Certificate) => {
    if (!accessToken || downloadingId) return;
    setDownloadingId(certificate.id);
    setError(null);
    try {
      const { url } = await api.downloadCertificate(certificate.id, accessToken);
      window.open(url, '_blank', 'noopener,noreferrer');
    } catch {
      setError('Не удалось получить ссылку на сертификат');
    } finally {
      setDownloadingId(null);
    }
  };

  return (
    <section className="space-y-5 px-4 py-5 pb-24">
      <div className="flex items-center gap-3">
        <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-50 text-amber-600">
          <Gift size={22} />
        </div>
        <div>
          <h2 className="text-xl font-bold text-gray-900">Подарочные сертификаты</h2>
          <p className="text-sm text-gray-500">Обменивайте бонусы на сертификаты партнёров</p>
        </div>
      </div>

      <div className="flex items-center justify-between rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 p-4 text-white shadow-sm">
        <div>
          <p className="text-xs text-blue-100">Доступно для обмена</p>
          <p className="mt-1 text-2xl font-bold">{formatBonuses(balance)}</p>
        </div>
        <WalletCards size={28} className="text-blue-100" />
      </div>

      <form onSubmit={handleSubmit} className="space-y-4 rounded-2xl border border-gray-100 bg-white p-4 shadow-sm">
        <h3 className="font-semibold text-gray-900">Новая заявка</h3>
        {loading ? (
          <p className="text-sm text-gray-500">Загружаем партнёров…</p>
        ) : partners.length === 0 ? (
          <p className="text-sm text-gray-500">Сейчас нет доступных партнёров для обмена.</p>
        ) : (
          <>
            <label className="block space-y-1.5 text-sm font-medium text-gray-700">
              <span>Партнёр</span>
              <select
                value={partnerId}
                onChange={(event) => setPartnerId(event.target.value)}
                className="h-11 w-full rounded-xl border border-gray-200 bg-white px-3 outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
              >
                {partners.map((partner) => (
                  <option key={partner.id} value={partner.id}>{partner.name}</option>
                ))}
              </select>
            </label>

            <label className="block space-y-1.5 text-sm font-medium text-gray-700">
              <span>Сумма в бонусах</span>
              <input
                required
                type="number"
                inputMode="decimal"
                min={selectedPartner?.min_exchange}
                max={selectedPartner?.max_exchange ?? undefined}
                step={selectedPartner?.exchange_step ?? '1'}
                value={amount}
                onChange={(event) => setAmount(event.target.value)}
                placeholder={`От ${formatBonuses(selectedPartner?.min_exchange ?? 0)}`}
                className="h-11 w-full rounded-xl border border-gray-200 px-3 outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
              />
            </label>

            {selectedPartner && (
              <p className="text-xs text-gray-500">
                Минимум {formatBonuses(selectedPartner.min_exchange)}
                {selectedPartner.max_exchange ? ` · максимум ${formatBonuses(selectedPartner.max_exchange)}` : ''}
                {' · '}шаг {formatBonuses(selectedPartner.exchange_step)}
              </p>
            )}
            {amount && !hasEnoughBalance && (
              <p className="text-xs text-red-600">Недостаточно бонусов для выбранной суммы</p>
            )}

            <button
              type="submit"
              disabled={!amountIsValid || submitting}
              className="h-11 w-full rounded-xl bg-blue-600 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {submitting ? 'Создаём заявку…' : 'Обменять бонусы'}
            </button>
          </>
        )}
      </form>

      {error && <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
      {success && <p role="status" className="rounded-xl bg-emerald-50 px-3 py-2 text-sm text-emerald-700">{success}</p>}

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="font-semibold text-gray-900">Мои заявки</h3>
          <button type="button" onClick={onNavigateToChat} className="flex items-center gap-1.5 text-xs font-medium text-blue-600">
            <MessageSquare size={14} /> Открыть бонусный чат
          </button>
        </div>

        {!loading && certificates.length === 0 && (
          <p className="rounded-2xl bg-white p-5 text-center text-sm text-gray-500 shadow-sm">Заявок пока нет</p>
        )}
        {certificates.map((certificate) => {
          const partner = partnerById.get(certificate.partner_id);
          return (
            <article key={certificate.id} className="rounded-2xl bg-white p-4 shadow-sm">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-semibold text-gray-900">{partner?.name ?? `Партнёр #${certificate.partner_id}`}</p>
                  <p className="mt-1 text-sm text-gray-600">{formatBonuses(certificate.amount)} бонусов</p>
                  <p className="mt-1 text-xs text-gray-400">
                    {new Date(certificate.created_at).toLocaleDateString('ru-RU')}
                  </p>
                </div>
                <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${statusStyles[certificate.status] ?? 'bg-gray-100 text-gray-600'}`}>
                  {statusLabels[certificate.status] ?? certificate.status}
                </span>
              </div>
              {certificate.cancel_reason && <p className="mt-3 text-xs text-red-600">Причина: {certificate.cancel_reason}</p>}
              {certificate.status === 'completed' && certificate.certificate_file_key && (
                <button
                  type="button"
                  onClick={() => handleDownload(certificate)}
                  disabled={downloadingId !== null}
                  className="mt-3 flex h-9 w-full items-center justify-center gap-2 rounded-xl bg-emerald-50 text-xs font-semibold text-emerald-700 disabled:opacity-50"
                >
                  <Download size={15} /> {downloadingId === certificate.id ? 'Готовим ссылку…' : 'Скачать сертификат'}
                </button>
              )}
            </article>
          );
        })}
      </div>
    </section>
  );
}
