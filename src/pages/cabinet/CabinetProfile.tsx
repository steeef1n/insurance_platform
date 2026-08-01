import { useState, type FormEvent } from 'react';
import { CheckCircle2, Save, UserRound } from 'lucide-react';
import { api } from '../../api/client';
import { useAuth } from '../../context/auth';

export default function CabinetProfile() {
  const { user, accessToken, updateProfile, confirmPhoneChange } = useAuth();
  const [firstName, setFirstName] = useState(user?.first_name ?? '');
  const [lastName, setLastName] = useState(user?.last_name ?? '');
  const [patronymic, setPatronymic] = useState(user?.patronymic ?? '');
  const [email, setEmail] = useState(user?.email ?? '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [phoneStep, setPhoneStep] = useState<'idle' | 'request' | 'old' | 'new'>('idle');
  const [newPhone, setNewPhone] = useState('');
  const [oldCode, setOldCode] = useState('');
  const [newCode, setNewCode] = useState('');
  const [phoneBusy, setPhoneBusy] = useState(false);
  const [phoneError, setPhoneError] = useState<string | null>(null);
  const [phoneSuccess, setPhoneSuccess] = useState(false);
  const [devCodes, setDevCodes] = useState<{ old: string; new: string } | null>(null);

  const canSubmit = firstName.trim() && lastName.trim() && email.trim() && !saving;

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!canSubmit) return;
    setSaving(true);
    setError(null);
    setSaved(false);
    try {
      await updateProfile({
        first_name: firstName.trim(),
        last_name: lastName.trim(),
        patronymic: patronymic.trim(),
        email: email.trim(),
      });
      setSaved(true);
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Не удалось сохранить профиль');
    } finally {
      setSaving(false);
    }
  };

  const handlePhoneRequest = async () => {
    if (!accessToken || newPhone.replace(/\D/g, '').length < 10) return;
    setPhoneBusy(true);
    setPhoneError(null);
    setPhoneSuccess(false);
    try {
      await api.requestPhoneChange(newPhone, accessToken);
      if (import.meta.env.DEV) {
        const [oldDebug, newDebug] = await Promise.all([
          api.getPhoneChangeDebugCode('old', accessToken),
          api.getPhoneChangeDebugCode('new', accessToken),
        ]);
        setDevCodes({ old: oldDebug.code, new: newDebug.code });
      }
      setPhoneStep('old');
    } catch (requestError) {
      setPhoneError(requestError instanceof Error ? requestError.message : 'Не удалось отправить коды');
    } finally {
      setPhoneBusy(false);
    }
  };

  const handleOldPhoneCode = async () => {
    if (!accessToken || oldCode.length !== 6) return;
    setPhoneBusy(true);
    setPhoneError(null);
    try {
      await api.verifyOldPhone(oldCode, accessToken);
      setPhoneStep('new');
    } catch (verifyError) {
      setPhoneError(verifyError instanceof Error ? verifyError.message : 'Не удалось подтвердить старый номер');
    } finally {
      setPhoneBusy(false);
    }
  };

  const handleNewPhoneCode = async () => {
    if (newCode.length !== 6) return;
    setPhoneBusy(true);
    setPhoneError(null);
    try {
      await confirmPhoneChange(newCode);
      setPhoneStep('idle');
      setNewPhone('');
      setOldCode('');
      setNewCode('');
      setDevCodes(null);
      setPhoneSuccess(true);
    } catch (confirmError) {
      setPhoneError(confirmError instanceof Error ? confirmError.message : 'Не удалось изменить номер');
    } finally {
      setPhoneBusy(false);
    }
  };

  return (
    <section className="px-4 py-5 pb-24">
      <div className="mb-5 flex items-center gap-3">
        <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-blue-50 text-blue-600">
          <UserRound size={22} />
        </div>
        <div>
          <h2 className="text-xl font-bold text-gray-900">Профиль</h2>
          <p className="text-sm text-gray-500">Личные и контактные данные</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4 rounded-2xl border border-gray-100 bg-white p-4 shadow-sm">
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="space-y-1.5 text-sm font-medium text-gray-700">
            <span>Имя</span>
            <input
              required
              maxLength={100}
              autoComplete="given-name"
              value={firstName}
              onChange={(event) => setFirstName(event.target.value)}
              className="h-11 w-full rounded-xl border border-gray-200 px-3 text-gray-900 outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
            />
          </label>
          <label className="space-y-1.5 text-sm font-medium text-gray-700">
            <span>Фамилия</span>
            <input
              required
              maxLength={100}
              autoComplete="family-name"
              value={lastName}
              onChange={(event) => setLastName(event.target.value)}
              className="h-11 w-full rounded-xl border border-gray-200 px-3 text-gray-900 outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
            />
          </label>
        </div>

        <label className="block space-y-1.5 text-sm font-medium text-gray-700">
          <span>Отчество <span className="font-normal text-gray-400">(если есть)</span></span>
          <input
            maxLength={100}
            autoComplete="additional-name"
            value={patronymic}
            onChange={(event) => setPatronymic(event.target.value)}
            className="h-11 w-full rounded-xl border border-gray-200 px-3 text-gray-900 outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
          />
        </label>

        <label className="block space-y-1.5 text-sm font-medium text-gray-700">
          <span>Email</span>
          <input
            required
            type="email"
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className="h-11 w-full rounded-xl border border-gray-200 px-3 text-gray-900 outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
          />
        </label>

        <label className="block space-y-1.5 text-sm font-medium text-gray-700">
          <span>Телефон</span>
          <input
            disabled
            value={user?.phone ?? ''}
            className="h-11 w-full cursor-not-allowed rounded-xl border border-gray-100 bg-gray-50 px-3 text-gray-500"
          />
          <span className="block text-xs font-normal text-gray-400">
            Для смены номера требуется подтверждение текущего и нового телефона.
          </span>
        </label>

        {error && <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
        {saved && (
          <p role="status" className="flex items-center gap-2 rounded-xl bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
            <CheckCircle2 size={16} /> Данные сохранены
          </p>
        )}

        <button
          type="submit"
          disabled={!canSubmit}
          className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-blue-600 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Save size={17} /> {saving ? 'Сохраняем…' : 'Сохранить изменения'}
        </button>
      </form>

      <div className="mt-4 space-y-3 rounded-2xl border border-gray-100 bg-white p-4 shadow-sm">
        <div>
          <h3 className="text-sm font-semibold text-gray-900">Безопасность номера</h3>
          <p className="mt-1 text-xs text-gray-500">Смена доступна только после подтверждения кодов со старого и нового телефонов.</p>
        </div>

        {phoneStep === 'idle' && (
          <button
            type="button"
            onClick={() => {
              setPhoneStep('request');
              setPhoneError(null);
              setPhoneSuccess(false);
            }}
            className="h-11 w-full rounded-xl border border-blue-200 text-sm font-semibold text-blue-700 transition hover:bg-blue-50"
          >
            Изменить номер
          </button>
        )}

        {phoneStep === 'request' && (
          <>
            <label className="block space-y-1.5 text-sm font-medium text-gray-700">
              <span>Новый номер</span>
              <input
                type="tel"
                autoComplete="tel"
                value={newPhone}
                onChange={(event) => setNewPhone(event.target.value)}
                placeholder="+7 900 000-00-00"
                className="h-11 w-full rounded-xl border border-gray-200 px-3 outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
              />
            </label>
            <button
              type="button"
              onClick={handlePhoneRequest}
              disabled={phoneBusy || newPhone.replace(/\D/g, '').length < 10}
              className="h-11 w-full rounded-xl bg-blue-600 text-sm font-semibold text-white disabled:opacity-50"
            >
              {phoneBusy ? 'Отправляем…' : 'Отправить коды'}
            </button>
          </>
        )}

        {phoneStep === 'old' && (
          <>
            <label className="block space-y-1.5 text-sm font-medium text-gray-700">
              <span>Код со старого номера</span>
              <input
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                value={oldCode}
                onChange={(event) => setOldCode(event.target.value.replace(/\D/g, '').slice(0, 6))}
                className="h-11 w-full rounded-xl border border-gray-200 px-3 tracking-[0.3em] outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
              />
            </label>
            {devCodes && <p className="text-xs text-amber-700">DEV-код: {devCodes.old}</p>}
            <button
              type="button"
              onClick={handleOldPhoneCode}
              disabled={phoneBusy || oldCode.length !== 6}
              className="h-11 w-full rounded-xl bg-blue-600 text-sm font-semibold text-white disabled:opacity-50"
            >
              Подтвердить старый номер
            </button>
          </>
        )}

        {phoneStep === 'new' && (
          <>
            <label className="block space-y-1.5 text-sm font-medium text-gray-700">
              <span>Код с нового номера</span>
              <input
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                value={newCode}
                onChange={(event) => setNewCode(event.target.value.replace(/\D/g, '').slice(0, 6))}
                className="h-11 w-full rounded-xl border border-gray-200 px-3 tracking-[0.3em] outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
              />
            </label>
            {devCodes && <p className="text-xs text-amber-700">DEV-код: {devCodes.new}</p>}
            <button
              type="button"
              onClick={handleNewPhoneCode}
              disabled={phoneBusy || newCode.length !== 6}
              className="h-11 w-full rounded-xl bg-blue-600 text-sm font-semibold text-white disabled:opacity-50"
            >
              {phoneBusy ? 'Сохраняем…' : 'Сохранить новый номер'}
            </button>
          </>
        )}

        {phoneStep !== 'idle' && (
          <button
            type="button"
            onClick={() => {
              setPhoneStep('idle');
              setPhoneError(null);
            }}
            className="h-11 w-full rounded-xl text-sm text-gray-500 hover:bg-gray-50"
          >
            Отмена
          </button>
        )}
        {phoneError && <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">{phoneError}</p>}
        {phoneSuccess && (
          <p role="status" className="flex items-center gap-2 rounded-xl bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
            <CheckCircle2 size={16} /> Номер телефона изменён
          </p>
        )}
      </div>
    </section>
  );
}
