import { useCallback, useEffect, useMemo, useState } from 'react';
import OwnerOperations, { type OwnerSection } from './OwnerOperations';
import {
  FileText,
  LayoutDashboard,
  LogOut,
  Save,
  Search,
  Settings,
  ShieldCheck,
  Store,
  Users,
} from 'lucide-react';
import {
  api,
  ApiError,
  type AdminAgent,
  type AdminSettings,
  type AdminUser,
  type LegalDocument,
  type Partner,
} from '../../api/client';

type Section = 'overview' | 'users' | 'managers' | 'partners' | 'settings' | 'legal' | OwnerSection;
type LegalMap = Record<'personal_data' | 'bonus_program', LegalDocument>;

const NAV: Array<{ id: Section; label: string; icon: typeof LayoutDashboard }> = [
  { id: 'overview', label: 'Обзор', icon: LayoutDashboard },
  { id: 'users', label: 'Пользователи', icon: Users },
  { id: 'managers', label: 'Менеджеры', icon: ShieldCheck },
  { id: 'partners', label: 'Партнёры', icon: Store },
  { id: 'settings', label: 'Настройки', icon: Settings },
  { id: 'legal', label: 'Юридические документы', icon: FileText },
  { id: 'operations', label: 'Заявки и сделки', icon: FileText },
  { id: 'chats', label: 'Чаты', icon: Users },
  { id: 'bonuses', label: 'Бонусы', icon: Settings },
  { id: 'certificates', label: 'Заявки на сертификаты', icon: Store },
  { id: 'reports', label: 'Отчёты', icon: LayoutDashboard },
];

const formatDate = (value: string) => new Intl.DateTimeFormat('ru-RU', {
  day: '2-digit', month: '2-digit', year: 'numeric',
}).format(new Date(value));

export default function AdminPage() {
  const [token, setToken] = useState(() => sessionStorage.getItem('ip_admin_token'));
  const [login, setLogin] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [codeSent, setCodeSent] = useState(false);
  const [passwordOnlyLogin, setPasswordOnlyLogin] = useState(false);
  const [devCode, setDevCode] = useState<string | null>(null);
  const [section, setSection] = useState<Section>('overview');
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [managers, setManagers] = useState<AdminAgent[]>([]);
  const [partners, setPartners] = useState<Partner[]>([]);
  const [settings, setSettings] = useState<AdminSettings | null>(null);
  const [legalDocuments, setLegalDocuments] = useState<LegalMap | null>(null);
  const [search, setSearch] = useState('');
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [legalType, setLegalType] = useState<'personal_data' | 'bonus_program'>('personal_data');
  const [legalVersion, setLegalVersion] = useState('');
  const [legalTitle, setLegalTitle] = useState('');
  const [legalContent, setLegalContent] = useState('');

  const loadData = useCallback(async (activeToken: string) => {
    setLoading(true);
    setError(null);
    try {
      const [nextUsers, nextManagers, nextPartners, nextSettings, nextLegal] = await Promise.all([
        api.adminListUsers(activeToken),
        api.adminListManagers(activeToken),
        api.adminListPartners(activeToken),
        api.adminGetSettings(activeToken),
        api.getCurrentLegalDocuments(),
      ]);
      setUsers(nextUsers);
      setManagers(nextManagers);
      setPartners(nextPartners);
      setSettings(nextSettings);
      setLegalDocuments(nextLegal);
    } catch (requestError) {
      if (requestError instanceof ApiError && (requestError.status === 401 || requestError.status === 403)) {
        sessionStorage.removeItem('ip_admin_token');
        setToken(null);
        setError('Доступ разрешён только администратору');
      } else {
        setError(requestError instanceof ApiError ? requestError.message : 'Не удалось загрузить админ-панель');
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!token) return;
    const initialLoad = window.setTimeout(() => {
      void loadData(token);
    }, 0);
    return () => window.clearTimeout(initialLoad);
  }, [loadData, token]);

  useEffect(() => {
    if (!success) return;
    const timeout = setTimeout(() => setSuccess(null), 4000);
    return () => clearTimeout(timeout);
  }, [success]);

  const activeUsers = useMemo(() => users.filter((user) => user.status === 'active').length, [users]);
  const activeManagers = useMemo(() => managers.filter((manager) => manager.is_active).length, [managers]);

  const requestCode = async () => {
    setBusy(true);
    setError(null);
    try {
      await api.supportRequestLoginCode(login.trim(), password);
      setCodeSent(true);
      try {
        const debug = await api.supportGetDebugCode(login.trim(), password);
        setDevCode(debug.code);
      } catch {
        setDevCode(null);
      }
    } catch (requestError) {
      if (requestError instanceof ApiError && requestError.status === 409) {
        // Owner accounts may deliberately have no phone and therefore no OTP challenge.
        setPasswordOnlyLogin(true);
        setCodeSent(true);
        setError(null);
      } else {
        setError(requestError instanceof ApiError ? requestError.message : 'Не удалось отправить код');
      }
    } finally {
      setBusy(false);
    }
  };

  const submitLogin = async () => {
    setBusy(true);
    setError(null);
    try {
      const result = await api.supportLogin(login.trim(), password, code);
      sessionStorage.setItem('ip_admin_token', result.access_token);
      setToken(result.access_token);
    } catch (requestError) {
      setError(requestError instanceof ApiError ? requestError.message : 'Ошибка входа');
    } finally {
      setBusy(false);
    }
  };

  const logout = () => {
    sessionStorage.removeItem('ip_admin_token');
    setToken(null);
    setCode('');
    setCodeSent(false);
    setPasswordOnlyLogin(false);
  };

  const runUserSearch = async () => {
    if (!token) return;
    setLoading(true);
    setError(null);
    try {
      setUsers(await api.adminListUsers(token, search.trim()));
    } catch (requestError) {
      setError(requestError instanceof ApiError ? requestError.message : 'Поиск не выполнен');
    } finally {
      setLoading(false);
    }
  };

  const deleteManager = async (manager: AdminAgent) => {
    if (!token || !window.confirm(`Удалить менеджера ${manager.display_name}?`)) return;
    setBusy(true); setError(null);
    try {
      try {
        await api.adminDeleteSupportAgent(manager.id, token);
      } catch (requestError) {
        if (!(requestError instanceof ApiError) || requestError.status !== 409) throw requestError;
        const candidates = managers.filter((item) => item.id !== manager.id && item.is_active && item.role === 'manager');
        const answer = window.prompt(`У менеджера есть незавершённые заявки. Введите ID менеджера-получателя:\n${candidates.map((item) => `${item.id} — ${item.display_name}`).join('\n')}`);
        const transferTo = Number(answer);
        if (!Number.isInteger(transferTo) || !candidates.some((item) => item.id === transferTo)) return;
        await api.adminDeleteSupportAgent(manager.id, token, transferTo);
      }
      setManagers((items) => items.filter((item) => item.id !== manager.id));
      setSuccess('Менеджер деактивирован, незавершённые заявки переданы.');
    } catch (requestError) {
      setError(requestError instanceof ApiError ? requestError.message : 'Не удалось удалить менеджера');
    } finally { setBusy(false); }
  };

  const updateManagerPermissions = async (manager: AdminAgent) => {
    if (!token) return;
    const raw = window.prompt('Права через запятую:\napplications, chats, deals, deals_create, certificates, reports, users_view', manager.permissions.join(', '));
    if (raw === null) return;
    const permissions = raw.split(',').map((value) => value.trim()).filter(Boolean);
    setBusy(true); setError(null);
    try { const updated = await api.adminUpdateSupportAgent(manager.id, permissions, token); setManagers(items => items.map(item => item.id === updated.id ? updated : item)); setSuccess('Права менеджера обновлены.'); }
    catch (requestError) { setError(requestError instanceof ApiError ? requestError.message : 'Не удалось обновить права'); }
    finally { setBusy(false); }
  };

  const permanentlyDeleteManager = async (manager: AdminAgent) => {
    if (!token || !window.confirm(`Удалить ${manager.display_name} из базы навсегда? Это действие необратимо.`)) return;
    setBusy(true); setError(null);
    try { await api.adminPermanentlyDeleteSupportAgent(manager.id, token); setManagers(items => items.filter(item => item.id !== manager.id)); setSuccess('Менеджер удалён из базы.'); }
    catch (requestError) { setError(requestError instanceof ApiError ? requestError.message : 'Не удалось удалить менеджера из базы'); }
    finally { setBusy(false); }
  };

  const toggleUserBlock = async (user: AdminUser) => {
    if (!token) return;
    let reason: string | null = null;
    let comment: string | null = null;
    if (user.status !== 'blocked') {
      reason = window.prompt('Причина блокировки: spam, fraud, duplicate, request, violation или other', 'other');
      if (!reason || !['spam', 'fraud', 'duplicate', 'request', 'violation', 'other'].includes(reason)) return;
      comment = window.prompt('Комментарий к блокировке (необязательно):') ?? null;
      if (!window.confirm('Заблокировать пользователя?')) return;
    } else if (!window.confirm('Разблокировать пользователя?')) return;
    setBusy(true); setError(null);
    try {
      const updated = user.status === 'blocked'
        ? await api.adminUnblockUser(user.id, token)
        : await api.adminBlockUser(user.id, reason!, comment, token);
      setUsers(items => items.map(item => item.id === user.id ? { ...item, status: updated.status } : item));
      setSuccess(updated.status === 'blocked' ? 'Пользователь заблокирован.' : 'Пользователь разблокирован.');
    } catch (requestError) { setError(requestError instanceof ApiError ? requestError.message : 'Не удалось изменить статус пользователя'); }
    finally { setBusy(false); }
  };

  const saveSettings = async () => {
    if (!token || !settings) return;
    setBusy(true);
    setError(null);
    setSuccess(null);
    try {
      const updated = await api.adminUpdateSettings({
        bonus_level_1_percent: settings.bonus_level_1_percent,
        bonus_level_2_percent: settings.bonus_level_2_percent,
        bonus_level_3_percent: settings.bonus_level_3_percent,
        bonus_level_4_percent: settings.bonus_level_4_percent,
        bonus_accrual_delay_days: settings.bonus_accrual_delay_days,
        bonus_min_exchange: settings.bonus_min_exchange,
        blocked_user_level_rule: settings.blocked_user_level_rule,
        sms_provider: settings.sms_provider,
        sms_sender_id: settings.sms_sender_id,
        sms_daily_limit_per_user: settings.sms_daily_limit_per_user,
      }, token);
      setSettings(updated);
      setSuccess('Настройки сохранены');
    } catch (requestError) {
      setError(requestError instanceof ApiError ? requestError.message : 'Настройки не сохранены');
    } finally {
      setBusy(false);
    }
  };

  const publishLegalDocument = async () => {
    if (!token) return;
    setBusy(true);
    setError(null);
    setSuccess(null);
    try {
      await api.adminPublishLegalDocument(legalType, {
        version: legalVersion.trim(),
        title: legalTitle.trim(),
        content: legalContent.trim(),
      }, token);
      setLegalDocuments(await api.getCurrentLegalDocuments());
      setLegalVersion('');
      setLegalTitle('');
      setLegalContent('');
      setSuccess('Новая редакция опубликована и стала текущей');
    } catch (requestError) {
      setError(requestError instanceof ApiError ? requestError.message : 'Редакция не опубликована');
    } finally {
      setBusy(false);
    }
  };

  if (!token) {
    return (
      <main className="min-h-screen bg-slate-950 px-4 py-10 text-slate-100">
        <section className="mx-auto mt-[8vh] w-full max-w-md rounded-3xl border border-white/10 bg-slate-900 p-7 shadow-2xl">
          <div className="mb-7 flex items-center gap-3">
            <div className="grid h-12 w-12 place-items-center rounded-2xl bg-blue-600"><ShieldCheck /></div>
            <div><p className="text-xs font-semibold uppercase tracking-[0.2em] text-blue-400">1СК</p><h1 className="text-xl font-bold">Админ-панель</h1></div>
          </div>
          <div className="space-y-4">
            <label className="block text-sm text-slate-300">Логин<input value={login} onChange={(event) => setLogin(event.target.value)} className="mt-2 h-12 w-full rounded-xl border border-white/10 bg-slate-800 px-4 text-white outline-none focus:border-blue-500" /></label>
            <label className="block text-sm text-slate-300">Пароль<input type="password" value={password} onChange={(event) => setPassword(event.target.value)} className="mt-2 h-12 w-full rounded-xl border border-white/10 bg-slate-800 px-4 text-white outline-none focus:border-blue-500" /></label>
            {codeSent && !passwordOnlyLogin && <label className="block text-sm text-slate-300">Код из SMS<input inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={code} onChange={(event) => setCode(event.target.value.replace(/\D/g, ''))} className="mt-2 h-12 w-full rounded-xl border border-white/10 bg-slate-800 px-4 text-center text-lg tracking-[0.35em] text-white outline-none focus:border-blue-500" /></label>}
            {passwordOnlyLogin && <p className="rounded-xl bg-blue-400/10 px-4 py-3 text-sm text-blue-200">Для этого аккаунта SMS не настроена. Войдите по логину и паролю.</p>}
            {devCode && <p className="rounded-xl bg-amber-400/10 px-4 py-3 text-sm text-amber-300">Локальный код: <b>{devCode}</b></p>}
            {error && <p className="rounded-xl bg-red-500/10 px-4 py-3 text-sm text-red-300">{error}</p>}
            <button onClick={codeSent ? submitLogin : requestCode} disabled={busy || !login.trim() || !password || (codeSent && !passwordOnlyLogin && code.length !== 6)} className="h-12 w-full rounded-xl bg-blue-600 font-semibold hover:bg-blue-500 disabled:opacity-50">{codeSent ? (passwordOnlyLogin ? 'Войти без SMS' : 'Войти') : 'Получить код'}</button>
          </div>
        </section>
      </main>
    );
  }

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900">
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-[1440px] items-center justify-between px-4 py-3 lg:px-8">
          <div className="flex items-center gap-3"><div className="grid h-10 w-10 place-items-center rounded-xl bg-slate-950 text-white"><ShieldCheck size={20} /></div><div><p className="text-xs font-bold tracking-[0.18em] text-blue-600">1СК</p><h1 className="font-bold">Управление платформой</h1></div></div>
          <button onClick={logout} className="flex h-11 items-center gap-2 rounded-xl border border-slate-200 px-4 text-sm font-medium hover:bg-slate-50"><LogOut size={17} /> <span className="hidden sm:inline">Выйти</span></button>
        </div>
      </header>

      <div className="mx-auto grid max-w-[1440px] gap-6 p-4 lg:grid-cols-[280px_1fr] lg:p-8">
        <nav className="flex gap-2 overflow-x-auto rounded-2xl bg-white p-2 shadow-sm lg:block lg:h-fit lg:space-y-1">
          {NAV.map((item) => {
            const Icon = item.icon;
            return <button key={item.id} onClick={() => setSection(item.id)} className={`flex min-h-11 shrink-0 items-center gap-3 rounded-xl px-3 py-2 text-left text-sm font-medium lg:w-full ${section === item.id ? 'bg-slate-950 text-white' : 'text-slate-600 hover:bg-slate-100'}`}><Icon size={18} className="shrink-0" /><span className="min-w-0 text-left leading-5">{item.label}</span></button>;
          })}
        </nav>

        <main className="min-w-0">
          {error && <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
          {success && <div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{success}</div>}
          {loading && <div className="mb-4 h-1 overflow-hidden rounded-full bg-blue-100"><div className="h-full w-1/2 animate-pulse rounded-full bg-blue-600" /></div>}

          {section === 'overview' && (
            <section>
              <h2 className="text-2xl font-bold">Обзор</h2><p className="mt-1 text-sm text-slate-500">Оперативное состояние основных справочников</p>
              <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {[['Пользователи', users.length, `${activeUsers} активных`], ['Менеджеры', activeManagers, `${managers.length - activeManagers} неактивных`], ['Партнёры', partners.length, `${partners.filter((partner) => partner.status === 'active').length} активных`], ['Юридические документы', legalDocuments ? 2 : 0, legalDocuments?.personal_data ? `Текущая версия: ${legalDocuments.personal_data.version}` : 'не загружено']].map(([label, value, note]) => <article key={String(label)} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><p className="text-sm text-slate-500">{label}</p><p className="mt-2 text-3xl font-bold">{value}</p><p className="mt-2 text-xs text-slate-400">{note}</p></article>)}
              </div>
            </section>
          )}

          {section === 'users' && (
            <section><h2 className="text-2xl font-bold">Пользователи</h2><div className="mt-5 flex gap-2"><div className="relative flex-1"><Search className="absolute left-3 top-3.5 text-slate-400" size={18} /><input value={search} onChange={(event) => setSearch(event.target.value)} onKeyDown={(event) => event.key === 'Enter' && void runUserSearch()} placeholder="ФИО, телефон или email" className="h-11 w-full rounded-xl border border-slate-200 bg-white pl-10 pr-3 outline-none focus:border-blue-500" /></div><button onClick={runUserSearch} className="h-11 rounded-xl bg-slate-950 px-5 text-sm font-medium text-white">Найти</button></div><div className="mt-4 overflow-x-auto rounded-2xl border border-slate-200 bg-white"><table className="w-full min-w-[760px] text-left text-sm"><thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr><th className="p-4">Пользователь</th><th>Контакты</th><th>Статус</th><th>Баланс</th><th>Регистрация</th><th className="p-4 text-right">Действие</th></tr></thead><tbody>{users.map((user) => <tr key={user.id} className="border-t border-slate-100"><td className="p-4 font-medium">{[user.last_name, user.first_name].filter(Boolean).join(' ') || `#${user.id}`}</td><td><p>{user.phone || '—'}</p><p className="text-xs text-slate-400">{user.email || '—'}</p></td><td><span className={`rounded-full px-2 py-1 text-xs ${user.status === 'active' ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'}`}>{user.status}</span></td><td>{user.balance}</td><td>{formatDate(user.created_at)}</td><td className="p-4 text-right"><button onClick={() => void toggleUserBlock(user)} disabled={busy || user.status === 'deleted'} className={`h-9 rounded-lg border px-3 text-xs font-medium disabled:opacity-50 ${user.status === 'blocked' ? 'border-emerald-200 text-emerald-700 hover:bg-emerald-50' : 'border-red-200 text-red-700 hover:bg-red-50'}`}>{user.status === 'blocked' ? 'Разблокировать' : 'Заблокировать'}</button></td></tr>)}</tbody></table></div></section>
          )}

          {section === 'managers' && (
            <section><h2 className="text-2xl font-bold">Менеджеры</h2><div className="mt-5 grid gap-3 md:grid-cols-2 xl:grid-cols-3">{managers.filter((manager) => manager.is_active).map((manager) => <article key={manager.id} className="rounded-2xl border border-slate-200 bg-white p-5"><div className="flex items-center justify-between"><h3 className="font-semibold">{manager.display_name}</h3><span className={`h-2.5 w-2.5 rounded-full ${manager.is_active ? 'bg-emerald-500' : 'bg-slate-300'}`} /></div><p className="mt-1 text-sm text-slate-500">@{manager.login} · {manager.role}</p><p className="mt-3 text-xs text-slate-400">{manager.phone || 'Телефон не указан'}</p><div className="mt-3 flex flex-wrap gap-1">{manager.permissions.map((permission) => <span key={permission} className="rounded-md bg-slate-100 px-2 py-1 text-xs">{permission}</span>)}</div><button onClick={() => void updateManagerPermissions(manager)} disabled={busy} className="mt-4 h-9 rounded-lg border border-blue-200 px-3 text-xs font-medium text-blue-700 hover:bg-blue-50 disabled:opacity-50">Изменить права</button><button onClick={() => void deleteManager(manager)} disabled={busy} className="mt-4 h-9 rounded-lg border border-red-200 px-3 text-xs font-medium text-red-700 hover:bg-red-50 disabled:opacity-50">Удалить менеджера</button></article>)}</div></section>
          )}

          {section === 'managers' && <section className="mt-8"><h2 className="text-xl font-bold">Неактивные менеджеры</h2><div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-3">{managers.filter(manager => !manager.is_active && !manager.is_owner).map(manager => <article key={manager.id} className="rounded-2xl border border-slate-200 bg-white p-5"><h3 className="font-semibold">{manager.display_name}</h3><p className="mt-1 text-sm text-slate-500">@{manager.login}</p><div className="mt-4 flex flex-col items-start gap-2"><button onClick={() => void updateManagerPermissions(manager)} disabled={busy} className="h-9 rounded-lg border border-blue-200 px-3 text-xs font-medium text-blue-700">Изменить права</button><button onClick={() => void permanentlyDeleteManager(manager)} disabled={busy} className="h-9 rounded-lg border border-red-300 px-3 text-xs font-medium text-red-700">Удалить из базы навсегда</button></div></article>)}{!managers.some(manager => !manager.is_active && !manager.is_owner) && <p className="text-sm text-slate-500">Нет неактивных менеджеров.</p>}</div></section>}

          {section === 'managers' && <OwnerOperations section="admins" token={token} users={users} managers={managers} />}

          {section === 'partners' && (
            <section><h2 className="text-2xl font-bold">Партнёры</h2><div className="mt-5 overflow-hidden rounded-2xl border border-slate-200 bg-white">{partners.map((partner) => <div key={partner.id} className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-4 last:border-0"><div><h3 className="font-medium">{partner.name}</h3><p className="text-xs text-slate-400">Шаг {partner.exchange_step}</p></div><div className="text-right"><p className="text-sm">{partner.min_exchange} — {partner.max_exchange ?? '∞'}</p><p className="text-xs text-slate-500">{partner.status}</p></div></div>)}</div></section>
          )}

          {section === 'settings' && settings && (
            <section><h2 className="text-2xl font-bold">Настройки</h2><div className="mt-5 rounded-2xl border border-slate-200 bg-white p-5"><div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{([1, 2, 3, 4] as const).map((level) => { const key = `bonus_level_${level}_percent` as const; return <label key={key} className="text-sm text-slate-600">Бонус, уровень {level}, %<input value={settings[key]} onChange={(event) => setSettings({ ...settings, [key]: event.target.value })} className="mt-2 h-11 w-full rounded-xl border border-slate-200 px-3" /></label>; })}<label className="text-sm text-slate-600">Задержка начисления, дней<input type="number" value={settings.bonus_accrual_delay_days} onChange={(event) => setSettings({ ...settings, bonus_accrual_delay_days: Number(event.target.value) })} className="mt-2 h-11 w-full rounded-xl border border-slate-200 px-3" /></label><label className="text-sm text-slate-600">Минимальный обмен<input value={settings.bonus_min_exchange} onChange={(event) => setSettings({ ...settings, bonus_min_exchange: event.target.value })} className="mt-2 h-11 w-full rounded-xl border border-slate-200 px-3" /></label><label className="text-sm text-slate-600">SMS provider<input value={settings.sms_provider} onChange={(event) => setSettings({ ...settings, sms_provider: event.target.value })} className="mt-2 h-11 w-full rounded-xl border border-slate-200 px-3" /></label><label className="text-sm text-slate-600">SMS limit / сутки<input type="number" value={settings.sms_daily_limit_per_user} onChange={(event) => setSettings({ ...settings, sms_daily_limit_per_user: Number(event.target.value) })} className="mt-2 h-11 w-full rounded-xl border border-slate-200 px-3" /></label></div><button onClick={saveSettings} disabled={busy} className="mt-5 flex h-11 items-center gap-2 rounded-xl bg-blue-600 px-5 text-sm font-semibold text-white disabled:opacity-50"><Save size={17} />Сохранить настройки</button></div></section>
          )}

          {section === 'legal' && legalDocuments && (
            <section><h2 className="text-2xl font-bold">Юридические документы</h2><div className="mt-5 grid gap-4 lg:grid-cols-2">{Object.values(legalDocuments).map((document) => <article key={document.document_type} className="rounded-2xl border border-slate-200 bg-white p-5"><p className="text-xs font-semibold uppercase tracking-wider text-blue-600">Текущая редакция · {document.version}</p><h3 className="mt-2 font-bold">{document.title}</h3><p className="mt-3 line-clamp-5 whitespace-pre-wrap text-sm leading-6 text-slate-500">{document.content}</p><p className="mt-3 text-xs text-slate-400">Действует с {formatDate(document.effective_at)}</p></article>)}</div><div className="mt-5 rounded-2xl border border-slate-200 bg-white p-5"><h3 className="font-bold">Опубликовать новую редакцию</h3><p className="mt-1 text-xs text-amber-700">Публикация немедленно сделает редакцию текущей. Существующая версия останется в истории.</p><div className="mt-4 grid gap-3 sm:grid-cols-2"><select value={legalType} onChange={(event) => setLegalType(event.target.value as typeof legalType)} className="h-11 rounded-xl border border-slate-200 px-3"><option value="personal_data">Персональные данные</option><option value="bonus_program">Бонусная программа</option></select><input value={legalVersion} onChange={(event) => setLegalVersion(event.target.value)} placeholder="Версия, например 1.0" className="h-11 rounded-xl border border-slate-200 px-3" /><input value={legalTitle} onChange={(event) => setLegalTitle(event.target.value)} placeholder="Заголовок" className="h-11 rounded-xl border border-slate-200 px-3 sm:col-span-2" /><textarea value={legalContent} onChange={(event) => setLegalContent(event.target.value)} placeholder="Полный утверждённый текст" rows={8} className="rounded-xl border border-slate-200 p-3 sm:col-span-2" /></div><button onClick={publishLegalDocument} disabled={busy || !legalVersion.trim() || !legalTitle.trim() || legalContent.trim().length < 20} className="mt-4 h-11 rounded-xl bg-slate-950 px-5 text-sm font-semibold text-white disabled:opacity-50">Опубликовать редакцию</button></div></section>
          )}
          {(['operations', 'chats', 'bonuses', 'certificates', 'reports'] as OwnerSection[]).includes(section as OwnerSection) && (
            <OwnerOperations section={section as OwnerSection} token={token} users={users} managers={managers} />
          )}
        </main>
        </div>
    </div>
  );
}
