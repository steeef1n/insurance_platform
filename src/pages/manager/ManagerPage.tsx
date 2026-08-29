import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Send, Trash2, Zap, LogOut, MessageSquare, Paperclip, RefreshCw, Menu, Search, X } from 'lucide-react';
import { api, ApiError, type ChatFile, type ChatMessage, type ManagerReport, type ManagerUser, type SupportApplication, type SupportCertificate, type SupportChatItem, type SupportDeal } from '../../api/client';
import { createClientMessageId } from '../../utils/clientMessageId';

const TOKEN_KEY = 'ip_support_token';
const POLL = 4000;
const PRODUCT_LABELS: Record<string, string> = {
  osago: 'ОСАГО',
  kasko: 'КАСКО',
  property: 'Имущество',
  personal: 'Личное страхование',
  pds: 'ПДС',
  legal: 'Юридические лица',
};
const STATUS_LABELS: Record<string, string> = {
  new: 'Новая',
  in_progress: 'В работе',
  documents_needed: 'Нужны документы',
  calculation_ready: 'Расчёт готов',
  paid: 'Оплачено',
  policy_issued: 'Полис выдан',
  rejected: 'Отказ',
  error: 'Ошибка',
};

function playNotificationSound() {
  try {
    const context = new window.AudioContext();
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.frequency.value = 740;
    gain.gain.setValueAtTime(0.04, context.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, context.currentTime + 0.18);
    oscillator.connect(gain);
    gain.connect(context.destination);
    oscillator.start();
    oscillator.stop(context.currentTime + 0.18);
    oscillator.addEventListener('ended', () => void context.close(), { once: true });
  } catch {
    // Browsers may block audio until the manager has interacted with the page.
  }
}

const managerDayFormatter = new Intl.DateTimeFormat('ru-RU', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
});

function managerDayLabel(iso: string): string {
  return managerDayFormatter.format(new Date(iso));
}

export default function ManagerPage() {
  const [token, setToken] = useState<string | null>(() => sessionStorage.getItem(TOKEN_KEY));
  const [login, setLogin] = useState('');
  const [password, setPassword] = useState('');
  const [loginStep, setLoginStep] = useState<'credentials' | 'code'>('credentials');
  const [loginCode, setLoginCode] = useState('');
  const [devLoginCode, setDevLoginCode] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const [chats, setChats] = useState<SupportChatItem[]>([]);
  const [freeApplications, setFreeApplications] = useState<SupportApplication[]>([]);
  const [activeChatId, setActiveChatId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [updatingApplication, setUpdatingApplication] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);
  const [templates, setTemplates] = useState<string[]>([]);
  const [showTemplates, setShowTemplates] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [chatQuery, setChatQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [assignmentFilter, setAssignmentFilter] = useState('all');
  const [workspaceTab, setWorkspaceTab] = useState<'mine' | 'free' | 'all'>('mine');
  const [workspaceView, setWorkspaceView] = useState<'chats' | 'deals' | 'certificates' | 'reports' | 'users'>('chats');
  const [workspaceError, setWorkspaceError] = useState<string | null>(null);
  const [managerPermissions, setManagerPermissions] = useState<string[]>(['applications', 'chats']);
  const [deals, setDeals] = useState<SupportDeal[]>([]);
  const [certificates, setCertificates] = useState<SupportCertificate[]>([]);
  const [managerUsers, setManagerUsers] = useState<ManagerUser[]>([]);
  const [managerReport, setManagerReport] = useState<ManagerReport | null>(null);
  const [periodFilter, setPeriodFilter] = useState('all');
  const [filterNow, setFilterNow] = useState(0);
  const [notification, setNotification] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const templatesRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const previousUnreadRef = useRef(0);
  const chatsLoadedRef = useRef(false);
  const notificationTimerRef = useRef<number | null>(null);

  const handleLogin = async () => {
    setError(null);
    setBusy(true);
    try {
      if (loginStep === 'credentials') {
        try {
          await api.supportRequestLoginCode(login.trim(), password);
          try {
            const debug = await api.supportGetDebugCode(login.trim(), password);
            setDevLoginCode(debug.code);
          } catch {
            // The server exposes this endpoint only while DEBUG_OTP_ENABLED is active.
            setDevLoginCode(null);
          }
          setLoginStep('code');
          return;
        } catch (requestError) {
          if (!(requestError instanceof ApiError) || requestError.status !== 409) {
            throw requestError;
          }
          // Transitional path for legacy support rows without a phone.
        }
      }
      const res = await api.supportLogin(
        login.trim(),
        password,
        loginStep === 'code' ? loginCode : undefined,
      );
      sessionStorage.setItem(TOKEN_KEY, res.access_token);
      if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
      setSidebarOpen(false);
      setToken(res.access_token);
    } catch (loginError) {
      if (loginError instanceof ApiError && loginError.status === 401 && loginStep === 'code') {
        setError('Неверный или истёкший код');
      } else if (loginError instanceof Error) {
        setError(loginError.message === 'invalid credentials' ? 'Неверный логин или пароль' : loginError.message);
      } else {
        setError('Не удалось войти');
      }
    } finally {
      setBusy(false);
    }
  };

  const handleLogout = () => {
    sessionStorage.removeItem(TOKEN_KEY);
    setToken(null);
    setChats([]);
    setActiveChatId(null);
    setLoginStep('credentials');
    setLoginCode('');
    setDevLoginCode(null);
  };

  const loadFreeApplications = useCallback(async () => {
    if (!token) return;
    try {
      setFreeApplications((await api.supportListApplications(token)).filter((application) => application.assigned_manager_id === null));
    } catch { setFreeApplications([]); }
  }, [token]);

  useEffect(() => {
    void loadFreeApplications();
    const interval = window.setInterval(() => { if (!document.hidden) void loadFreeApplications(); }, 15000);
    return () => window.clearInterval(interval);
  }, [loadFreeApplications]);

  useEffect(() => {
    if (!token) return;
    void api.supportManagerProfile(token).then((profile) => setManagerPermissions(profile.permissions)).catch(() => setManagerPermissions(['applications', 'chats']));
  }, [token]);

  useEffect(() => {
    if (!token) return;
    if (workspaceView === 'deals' && managerPermissions.includes('deals')) void api.supportListDeals(token).then(setDeals).catch(() => setDeals([]));
    if (workspaceView === 'certificates' && managerPermissions.includes('certificates')) void api.supportListCertificates(token).then(setCertificates).catch(() => setCertificates([]));
    if (workspaceView === 'users' && managerPermissions.includes('users_view')) void api.supportManagerUsers(token).then(setManagerUsers).catch(() => setManagerUsers([]));
    if (workspaceView === 'reports' && managerPermissions.includes('reports')) void api.supportManagerReport(token).then(setManagerReport).catch(() => setManagerReport(null));
  }, [managerPermissions, token, workspaceView]);

  const loadChats = useCallback(async () => {
    if (!token) return;
    try {
      const res = await api.supportListChats(token);
      const unreadTotal = res.chats.reduce((total, chat) => total + chat.unread_count, 0);
      if (chatsLoadedRef.current && unreadTotal > previousUnreadRef.current) {
        const newCount = unreadTotal - previousUnreadRef.current;
        setNotification(`Новые сообщения: ${newCount}`);
        playNotificationSound();
        if (notificationTimerRef.current !== null) window.clearTimeout(notificationTimerRef.current);
        notificationTimerRef.current = window.setTimeout(() => setNotification(null), 5000);
      }
      previousUnreadRef.current = unreadTotal;
      chatsLoadedRef.current = true;
      setChats(res.chats);
    } catch {
      /* token expired */
    }
  }, [token]);

  useEffect(() => {
    const initialLoad = window.setTimeout(loadChats, 0);
    const t = setInterval(loadChats, POLL * 2);
    return () => {
      window.clearTimeout(initialLoad);
      clearInterval(t);
    };
  }, [loadChats]);

  useEffect(() => () => {
    if (notificationTimerRef.current !== null) window.clearTimeout(notificationTimerRef.current);
  }, []);

  useEffect(() => {
    const initialTick = window.setTimeout(() => setFilterNow(Date.now()), 0);
    const tick = window.setInterval(() => setFilterNow(Date.now()), 60_000);
    return () => {
      window.clearTimeout(initialTick);
      window.clearInterval(tick);
    };
  }, []);

  const loadMessages = useCallback(async () => {
    if (!token || !activeChatId) return;
    try {
      const res = await api.listMessages(activeChatId, token);
      setMessages([...res.messages].reverse());
      await api.supportMarkChatRead(activeChatId, res.messages[0]?.id ?? null, token);
      setChats((current) => current.map((chat) => (
        chat.id === activeChatId ? { ...chat, unread_count: 0 } : chat
      )));
    } catch (loadError) {
      setChatError(loadError instanceof Error ? loadError.message : 'Не удалось загрузить сообщения');
    }
  }, [token, activeChatId]);

  useEffect(() => {
    const initialLoad = window.setTimeout(() => {
      setMessages([]);
      loadMessages();
    }, 0);
    const t = setInterval(loadMessages, POLL);
    return () => {
      window.clearTimeout(initialLoad);
      clearInterval(t);
    };
  }, [loadMessages]);

  useEffect(() => {
    api.listTemplates('support')
      .then((rows) => setTemplates(rows.map((r) => r.text)))
      .catch(() => setTemplates([]));
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  useEffect(() => {
    if (!showTemplates) return;
    const handler = (e: MouseEvent) => {
      if (templatesRef.current && !templatesRef.current.contains(e.target as Node)) {
        setShowTemplates(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [showTemplates]);

  const handleSend = async () => {
    const body = input.trim();
    if (!body || !token || !activeChatId || sending) return;
    setSending(true);
    setChatError(null);
    setInput('');
    try {
      await api.sendMessage(activeChatId, body, token, createClientMessageId());
      await loadMessages();
      loadChats();
    } catch (sendError) {
      setInput(body);
      setChatError(sendError instanceof Error ? sendError.message : 'Не удалось отправить сообщение');
    } finally {
      setSending(false);
    }
  };

  const handleDelete = async (messageId: string) => {
    if (!token || !activeChatId) return;
    setChatError(null);
    setMessages((prev) => prev.filter((m) => m.id !== messageId));
    try {
      await api.deleteMessage(activeChatId, messageId, token);
    } catch (deleteError) {
      setChatError(deleteError instanceof Error ? deleteError.message : 'Не удалось удалить сообщение');
      loadMessages();
    }
  };

  const takeFreeApplication = async (applicationId: string) => {
    if (!token || updatingApplication) return;
    setUpdatingApplication(true); setChatError(null);
    try { await api.supportAssignApplication(applicationId, token); await Promise.all([loadFreeApplications(), loadChats()]); }
    catch (error) { setChatError(error instanceof Error ? error.message : 'Не удалось взять заявку в работу'); }
    finally { setUpdatingApplication(false); }
  };

  const handleAssignApplication = async () => {
    if (!token || !activeChat?.application || updatingApplication) return;
    setUpdatingApplication(true);
    setChatError(null);
    try {
      await api.supportAssignApplication(activeChat.application.id, token);
      await Promise.all([loadChats(), loadMessages()]);
    } catch (assignmentError) {
      setChatError(
        assignmentError instanceof Error
          ? assignmentError.message
          : 'Не удалось назначить менеджера',
      );
    } finally {
      setUpdatingApplication(false);
    }
  };

  const handleApplicationStatus = async (newStatus: string) => {
    if (!token || !activeChat?.application || updatingApplication) return;
    setUpdatingApplication(true);
    setChatError(null);
    try {
      await api.supportChangeApplicationStatus(activeChat.application.id, newStatus, token);
      await Promise.all([loadChats(), loadMessages()]);
    } catch (statusError) {
      setChatError(
        statusError instanceof Error
          ? statusError.message
          : 'Не удалось изменить статус заявки',
      );
    } finally {
      setUpdatingApplication(false);
    }
  };

  const uploadFile = useCallback(async (file: File) => {
    if (!token || !activeChatId) return;
    const extension = file.name.split('.').pop()?.toLowerCase();
    const allowedExtensions = ['jpg', 'jpeg', 'png', 'pdf', 'heic'];
    const allowedMimes = ['image/jpeg', 'image/png', 'application/pdf', 'image/heic'];
    if (
      (!extension || !allowedExtensions.includes(extension)) &&
      !allowedMimes.includes(file.type)
    ) {
      setChatError('Недопустимый формат файла. Разрешены: jpg, png, pdf, heic');
      return;
    }
    if (file.size > 20_000_000) {
      setChatError('Файл превышает допустимый размер 20 МБ');
      return;
    }
    setUploading(true);
    setChatError(null);
    try {
      const uploaded = await api.uploadChatFile(activeChatId, file, token);
      await api.sendFileMessage(activeChatId, uploaded.file_id, token, createClientMessageId());
      await loadMessages();
      loadChats();
    } catch (uploadError) {
      setChatError(uploadError instanceof Error ? uploadError.message : 'Не удалось отправить файл');
    } finally {
      setUploading(false);
    }
  }, [token, activeChatId, loadMessages, loadChats]);

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const fileInput = event.currentTarget;
    const file = fileInput.files?.[0];
    if (!file || uploading) return;
    await uploadFile(file);
    fileInput.value = '';
  };

  const handlePaste = useCallback(async (event: React.ClipboardEvent) => {
    if (uploading) return;
    const item = [...event.clipboardData.items].find((entry) => entry.type.startsWith('image/'));
    if (!item) return;
    const blob = item.getAsFile();
    if (!blob) return;
    event.preventDefault();
    const extension = item.type.split('/')[1] || 'png';
    await uploadFile(new File([blob], `paste-${Date.now()}.${extension}`, { type: item.type }));
  }, [uploadFile, uploading]);

  const handleDownload = async (file: ChatFile) => {
    if (!token) return;
    setChatError(null);
    try {
      const response = await fetch(file.url, { headers: { Authorization: `Bearer ${token}` } });
      if (!response.ok) throw new Error(`Не удалось скачать файл: ${response.status}`);
      const objectUrl = URL.createObjectURL(await response.blob());
      const link = document.createElement('a');
      link.href = objectUrl;
      link.download = file.name;
      link.click();
      URL.revokeObjectURL(objectUrl);
    } catch (downloadError) {
      setChatError(downloadError instanceof Error ? downloadError.message : 'Не удалось скачать файл');
    }
  };

  const fmtTime = (iso: string) => {
    const d = new Date(iso);
    return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  };

  const ownerName = (c: SupportChatItem) => {
    const name = [c.owner.first_name, c.owner.last_name].filter(Boolean).join(' ');
    return name || c.owner.phone || `Клиент #${c.owner.id}`;
  };

  const chatLabel = (c: SupportChatItem) => {
    if (c.application) return PRODUCT_LABELS[c.application.product] ?? c.application.product;
    if (c.type === 'bonus') return 'Бонусы';
    if (c.type === 'insurance') return 'Страховка';
    return 'Основной';
  };

  const chatMeta = (c: SupportChatItem) => {
    if (c.application) {
      const status = STATUS_LABELS[c.application.status] ?? c.application.status;
      return `${status} · #${c.application.id.slice(0, 8)}`;
    }
    return c.last_message_at ? fmtTime(c.last_message_at) : 'пустой';
  };

  const managerId = useMemo(() => { try { return Number(JSON.parse(atob((token ?? '').split('.')[1] ?? '')).subject_id) || null; } catch { return null; } }, [token]);

  const filteredChats = useMemo(() => {
    const query = chatQuery.trim().toLocaleLowerCase('ru');
    const periodStart = filterNow === 0
      ? null
      : periodFilter === 'today'
      ? new Date(new Date(filterNow).setHours(0, 0, 0, 0)).getTime()
      : periodFilter === 'week'
        ? filterNow - 7 * 24 * 60 * 60 * 1000
        : null;

    return chats.filter((chat) => {
      const searchable = [
        ownerName(chat),
        chat.owner.phone,
        chat.id,
        chat.application?.id,
        chat.application ? PRODUCT_LABELS[chat.application.product] : null,
      ].filter(Boolean).join(' ').toLocaleLowerCase('ru');
      if (query && !searchable.includes(query)) return false;
      if (typeFilter === 'application' && !chat.application) return false;
      if (typeFilter !== 'all' && typeFilter !== 'application' && chat.type !== typeFilter) return false;
      if (statusFilter !== 'all' && chat.application?.status !== statusFilter) return false;
      if (workspaceTab === 'mine' && chat.application?.assigned_manager_id !== managerId) return false;
      if (workspaceTab === 'free' && chat.application?.assigned_manager_id !== null) return false;
      if (workspaceTab === 'free' && !chat.application) return false;
      if (assignmentFilter === 'assigned' && chat.application?.assigned_manager_id == null) return false;
      if (assignmentFilter === 'unassigned' && chat.application?.assigned_manager_id != null) return false;
      if (periodStart !== null) {
        if (!chat.last_message_at || new Date(chat.last_message_at).getTime() < periodStart) return false;
      }
      return true;
    });
  }, [assignmentFilter, chatQuery, chats, filterNow, managerId, periodFilter, statusFilter, typeFilter, workspaceTab]);

  // ---------- Login screen ----------
  if (!token) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center px-4">
        <div className="w-full max-w-[360px] bg-white rounded-2xl shadow-xl p-6 space-y-4">
          <div className="text-center">
            <h1 className="text-xl font-bold text-gray-900">Кабинет менеджера</h1>
            <p className="text-sm text-gray-500 mt-1">Вход по паролю и коду из SMS</p>
          </div>
          <input
            type="text"
            value={login}
            onChange={(e) => setLogin(e.target.value)}
            disabled={loginStep === 'code'}
            placeholder="Логин"
            className="w-full h-12 px-4 bg-gray-50 border border-gray-200 rounded-xl text-base sm:text-sm focus:outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
          />
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && loginStep === 'credentials' && handleLogin()}
            disabled={loginStep === 'code'}
            placeholder="Пароль"
            className="w-full h-12 px-4 bg-gray-50 border border-gray-200 rounded-xl text-base sm:text-sm focus:outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
          />
          {loginStep === 'code' && (
            <>
              <input
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                value={loginCode}
                onChange={(event) => setLoginCode(event.target.value.replace(/\D/g, '').slice(0, 6))}
                onKeyDown={(event) => event.key === 'Enter' && loginCode.length === 6 && handleLogin()}
                placeholder="Код из SMS"
                className="w-full h-12 px-4 bg-gray-50 border border-gray-200 rounded-xl text-base sm:text-sm tracking-[0.3em] focus:outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
              />
              {devLoginCode && <p className="text-xs text-amber-700">DEV-код: {devLoginCode}</p>}
            </>
          )}
          {error && <p className="text-xs text-red-600 bg-red-50 rounded-lg px-3 py-2">{error}</p>}
          <button
            onClick={handleLogin}
            disabled={busy || !login || !password || (loginStep === 'code' && loginCode.length !== 6)}
            className="w-full h-12 bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold rounded-xl transition-all active:scale-[0.98] disabled:opacity-50"
          >
            {busy ? 'Подождите…' : loginStep === 'credentials' ? 'Отправить код' : 'Войти'}
          </button>
          {loginStep === 'code' && (
            <button
              type="button"
              onClick={() => {
                setLoginStep('credentials');
                setLoginCode('');
                setDevLoginCode(null);
                setError(null);
              }}
              className="w-full h-11 text-sm text-gray-500 hover:text-gray-700"
            >
              Изменить логин или пароль
            </button>
          )}
          <p className="text-center text-xs text-gray-400">
            <a href="/" className="text-blue-500">← на сайт</a>
          </p>
        </div>
      </div>
    );
  }

  const activeChat = chats.find((c) => c.id === activeChatId);

  // ---------- Workspace ----------
  return (
    <div className="min-h-screen bg-gray-100 flex justify-center">
      <div className="w-full max-w-[900px] bg-[#F5F7FA] shadow-2xl flex flex-col h-screen">
        {notification && (
          <div role="status" className="fixed right-4 top-16 z-50 rounded-xl bg-gray-950 px-4 py-3 text-sm font-medium text-white shadow-xl">
            {notification}
          </div>
        )}
        {/* Header */}
        <header className="bg-white border-b border-gray-100 px-2 sm:px-4 h-14 flex items-center justify-between flex-shrink-0">
          <div className="flex min-w-0 items-center gap-1">
            <button
              type="button"
              onClick={() => setSidebarOpen((open) => !open)}
              aria-label="Открыть список диалогов"
              className="w-11 h-11 md:hidden flex items-center justify-center text-gray-500 hover:text-blue-600"
            >
              <Menu size={21} />
            </button>
            <h1 className="truncate text-sm font-semibold text-gray-900 sm:text-base">Кабинет менеджера</h1>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={loadChats} aria-label="Обновить диалоги" className="w-11 h-11 flex items-center justify-center text-gray-400 hover:text-blue-500">
              <RefreshCw size={18} />
            </button>
            <button onClick={handleLogout} aria-label="Выйти" className="w-11 h-11 flex items-center justify-center text-gray-400 hover:text-red-500">
              <LogOut size={18} />
            </button>
          </div>
        </header>
                <nav aria-label="Разделы кабинета" className="border-b border-gray-100 bg-white px-2 py-2"><div className="flex gap-1 overflow-x-auto">{([['chats', 'Чаты', 'chats'], ['deals', 'Сделки', 'deals'], ['certificates', 'Сертификаты', 'certificates'], ['reports', 'Отчёты', 'reports'], ['users', 'Клиенты', 'users_view']] as const).filter(([, , permission]) => managerPermissions.includes(permission)).map(([view, label]) => <button key={view} onClick={() => setWorkspaceView(view)} className={`h-9 shrink-0 rounded-lg px-3 text-xs font-medium ${workspaceView === view ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-600'}`}>{label}</button>)}</div></nav>
                {workspaceView !== 'chats' && <section className="flex-1 overflow-y-auto bg-[#F5F7FA] p-4">{workspaceError && <p role="alert" className="mb-3 rounded-lg bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">{workspaceError}</p>}{workspaceView === 'deals' && <><h2 className="text-lg font-semibold">Мои сделки</h2><div className="mt-3 space-y-2">{deals.length ? deals.map((deal) => <article key={deal.id} className="rounded-xl bg-white p-3 text-sm"><b>{PRODUCT_LABELS[deal.product] ?? deal.product}</b><p className="mt-1 text-gray-500">Клиент #{deal.user_id} · {deal.status} · {deal.policy_amount} ₽</p><p className="text-xs text-gray-400">Дата полиса: {deal.policy_date}</p><select aria-label={`Статус сделки ${deal.id}`} value={deal.status} onChange={(event) => { if (token) void api.supportChangeDealStatus(deal.id, event.target.value, token).then((updated) => { setWorkspaceError(null); setDeals((rows) => rows.map((row) => row.id === updated.id ? updated : row)); }).catch((actionError) => setWorkspaceError(actionError instanceof Error ? actionError.message : 'Не удалось сменить статус сделки')); }} className="mt-2 h-9 rounded-lg border px-2 text-xs">{Object.entries(STATUS_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select>{!['policy_issued', 'rejected', 'error'].includes(deal.status) && <button onClick={() => { if (token && window.confirm('Завершить сделку и выдать полис?')) void api.supportCompleteDeal(deal.id, token).then((updated) => { setWorkspaceError(null); setDeals((rows) => rows.map((row) => row.id === updated.id ? updated : row)); }).catch((actionError) => setWorkspaceError(actionError instanceof Error ? actionError.message : 'Не удалось завершить сделку')); }} className="ml-2 h-9 rounded-lg bg-emerald-600 px-3 text-xs font-medium text-white">Завершить сделку</button>}</article>) : <p className="text-sm text-gray-500">Сделок пока нет.</p>}</div></>}{workspaceView === 'certificates' && <><h2 className="text-lg font-semibold">Мои сертификаты</h2><div className="mt-3 space-y-2">{certificates.length ? certificates.map((certificate) => <article key={certificate.id} className="rounded-xl bg-white p-3 text-sm"><b>Сертификат #{certificate.id.slice(0, 8)}</b><p className="mt-1 text-gray-500">Клиент #{certificate.user_id} · {certificate.status} · {certificate.amount} ₽</p><select aria-label={`Статус сертификата ${certificate.id}`} value={certificate.status} onChange={(event) => { if (token) void api.supportChangeCertificateStatus(certificate.id, event.target.value, token).then((updated) => { setWorkspaceError(null); setCertificates((rows) => rows.map((row) => row.id === updated.id ? updated : row)); }).catch((actionError) => setWorkspaceError(actionError instanceof Error ? actionError.message : 'Не удалось сменить статус сертификата')); }} className="mt-2 h-9 rounded-lg border px-2 text-xs">{['new', 'confirming', 'in_progress'].map((status) => <option key={status} value={status}>{status}</option>)}</select></article>) : <p className="text-sm text-gray-500">Заявок на сертификаты пока нет.</p>}</div></>}{workspaceView === 'reports' && <><h2 className="text-lg font-semibold">Мой отчёт</h2>{managerReport ? <div className="mt-3 grid gap-3 sm:grid-cols-3">{[['Сделки', managerReport.deals_count, `${managerReport.deals_amount} ₽`], ['Сертификаты', managerReport.certificates_count, `${managerReport.certificates_amount} ₽`], ['Клиенты', managerReport.clients_count, 'в моей работе']].map(([title, value, note]) => <article key={String(title)} className="rounded-xl bg-white p-4"><p className="text-sm text-gray-500">{title}</p><p className="mt-1 text-2xl font-bold">{value}</p><p className="text-xs text-gray-400">{note}</p></article>)}</div> : <p className="mt-3 text-sm text-gray-500">Загружаем отчёт…</p>}</>}{workspaceView === 'users' && <><h2 className="text-lg font-semibold">Мои клиенты</h2><div className="mt-3 space-y-2">{managerUsers.length ? managerUsers.map((user) => <article key={user.id} className="rounded-xl bg-white p-3 text-sm"><b>{[user.first_name, user.last_name].filter(Boolean).join(' ') || `Клиент #${user.id}`}</b><p className="mt-1 text-gray-500">{user.phone ?? user.email ?? 'Контакты отсутствуют'} · {user.status}</p></article>) : <p className="text-sm text-gray-500">Клиентов в вашей работе пока нет.</p>}</div></>}</section>}
                {workspaceView === 'chats' && <>
        <nav aria-label="Выбор заявок" className="md:hidden border-b border-gray-100 bg-white px-2 py-2"><div className="grid grid-cols-3 gap-1 rounded-xl bg-gray-100 p-1">{([['mine', 'Мои заявки'], ['free', `Свободные · ${freeApplications.length}`], ['all', 'Все заявки']] as const).map(([value, label]) => <button key={value} onClick={() => { setWorkspaceTab(value); setSidebarOpen(true); }} className={`h-9 rounded-lg text-xs font-medium ${workspaceTab === value ? 'bg-white text-blue-700 shadow-sm' : 'text-gray-500'}`}>{label}</button>)}</div></nav>
        {freeApplications.length > 0 && <section className="hidden md:block border-b border-amber-100 bg-amber-50 px-4 py-3"><div className="flex items-center justify-between"><h2 className="text-sm font-semibold text-amber-900">Свободные заявки ({freeApplications.length})</h2><button onClick={loadFreeApplications} className="text-xs text-amber-800 underline">Обновить</button></div><div className="mt-2 flex flex-wrap gap-2">{freeApplications.map((application) => <button key={application.id} onClick={() => void takeFreeApplication(application.id)} disabled={updatingApplication} className="rounded-lg bg-amber-600 px-3 py-2 text-xs font-medium text-white disabled:opacity-50">{PRODUCT_LABELS[application.product] ?? application.product} · #{application.id.slice(0, 8)} — Взять в работу</button>)}</div></section>}

        <div className="relative flex flex-1 min-h-0 overflow-hidden">
          {sidebarOpen && (
            <button
              type="button"
              aria-label="Закрыть список диалогов"
              onClick={() => setSidebarOpen(false)}
              className="fixed inset-0 z-30 bg-gray-950/30 md:hidden"
            />
          )}
          {/* Chat list */}
          <aside className={`fixed inset-y-0 left-0 z-40 w-[min(86vw,320px)] bg-white border-r border-gray-100 overflow-y-auto flex-shrink-0 shadow-xl transition-transform duration-200 md:static md:w-[280px] md:translate-x-0 md:shadow-none ${
            sidebarOpen ? 'translate-x-0' : '-translate-x-full'
          }`}>
            <div className="sticky top-0 z-10 flex h-14 items-center justify-between border-b border-gray-100 bg-white px-4 md:hidden">
              <span className="text-sm font-semibold text-gray-900">Диалоги</span>
              <button
                type="button"
                onClick={() => setSidebarOpen(false)}
                aria-label="Закрыть список диалогов"
                className="flex h-11 w-11 items-center justify-center text-gray-500"
              >
                <X size={20} />
              </button>
            </div>
            <div className="sticky top-14 z-[5] border-b border-gray-100 bg-white p-3 md:top-0"><div className="mb-2 grid grid-cols-3 gap-1 rounded-xl bg-gray-100 p-1">{([['mine', 'Мои заявки'], ['free', `Свободные · ${freeApplications.length}`], ['all', 'Все заявки']] as const).map(([value, label]) => <button key={value} onClick={() => setWorkspaceTab(value)} className={`h-9 rounded-lg text-xs font-medium ${workspaceTab === value ? 'bg-white text-blue-700 shadow-sm' : 'text-gray-500'}`}>{label}</button>)}</div><label className="relative block">
                <span className="sr-only">Поиск по клиенту или заявке</span>
                <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                <input
                  type="search"
                  value={chatQuery}
                  onChange={(event) => setChatQuery(event.target.value)}
                  placeholder="Поиск по клиенту или заявке"
                  className="h-11 w-full rounded-xl border border-gray-200 bg-gray-50 pl-9 pr-3 text-xs outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
                />
              </label>
              <div className="mt-2 grid grid-cols-2 gap-2">
                <select
                  value={typeFilter}
                  onChange={(event) => setTypeFilter(event.target.value)}
                  aria-label="Тип диалога"
                  className="h-11 min-w-0 rounded-xl border border-gray-200 bg-white px-2 text-xs text-gray-600"
                >
                  <option value="all">Все типы</option>
                  <option value="application">Заявки</option>
                  <option value="main">Основные</option>
                  <option value="bonus">Бонусы</option>
                  <option value="insurance">Страховка</option>
                </select>
                <select
                  value={statusFilter}
                  onChange={(event) => setStatusFilter(event.target.value)}
                  aria-label="Статус заявки"
                  className="h-11 min-w-0 rounded-xl border border-gray-200 bg-white px-2 text-xs text-gray-600"
                >
                  <option value="all">Все статусы</option>
                  {Object.entries(STATUS_LABELS).map(([value, label]) => (
                    <option key={value} value={value}>{label}</option>
                  ))}
                </select>
                <select
                  value={assignmentFilter}
                  onChange={(event) => setAssignmentFilter(event.target.value)}
                  aria-label="Ответственный менеджер"
                  className="h-11 min-w-0 rounded-xl border border-gray-200 bg-white px-2 text-xs text-gray-600"
                >
                  <option value="all">Все менеджеры</option>
                  <option value="assigned">Назначенные</option>
                  <option value="unassigned">Без менеджера</option>
                </select>
                <select
                  value={periodFilter}
                  onChange={(event) => setPeriodFilter(event.target.value)}
                  aria-label="Период"
                  className="h-11 min-w-0 rounded-xl border border-gray-200 bg-white px-2 text-xs text-gray-600"
                >
                  <option value="all">За всё время</option>
                  <option value="today">Сегодня</option>
                  <option value="week">7 дней</option>
                </select>
              </div>
            </div>
            {chats.length === 0 && (
              <p className="text-xs text-gray-400 text-center mt-8 px-4">Чатов пока нет</p>
            )}
            {chats.length > 0 && filteredChats.length === 0 && (
              <p className="text-xs text-gray-400 text-center mt-8 px-4">Ничего не найдено</p>
            )}
            {filteredChats.map((c) => (
              <button
                key={c.id}
                onClick={() => {
                  setActiveChatId(c.id);
                  setSidebarOpen(false);
                }}
                className={`w-full text-left px-4 py-3 border-b border-gray-50 transition-colors ${
                  activeChatId === c.id ? 'bg-blue-50' : 'hover:bg-gray-50'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-medium text-gray-900 truncate">{ownerName(c)}</span>
                  <span className="flex flex-shrink-0 items-center gap-1">
                    <span className={`text-[10px] px-1.5 py-0.5 rounded-full ${
                      c.type === 'bonus' ? 'bg-amber-50 text-amber-600' : 'bg-blue-50 text-blue-600'
                    }`}>
                      {chatLabel(c)}
                    </span>
                    {c.unread_count > 0 && (
                      <span className="min-w-5 rounded-full bg-red-500 px-1.5 py-0.5 text-center text-[10px] font-bold text-white">
                        {c.unread_count > 99 ? '99+' : c.unread_count}
                      </span>
                    )}
                  </span>
                </div>
                <div className="text-xs text-gray-400 mt-0.5">
                  {chatMeta(c)}
                </div>
              </button>
            ))}
          </aside>

          {/* Conversation */}
          <div className="flex-1 flex flex-col min-w-0">
            {!activeChat ? (
              <div className="flex-1 flex flex-col items-center justify-center text-gray-300 gap-2">
                <MessageSquare size={40} />
                <p className="text-sm text-gray-400">Выберите чат слева</p>
              </div>
            ) : (
              <>
                <div className="bg-white border-b border-gray-100 px-3 sm:px-4 py-2.5 flex-shrink-0">
                  <span className="block truncate text-sm font-medium text-gray-900 sm:inline">{ownerName(activeChat)}</span>
                  {activeChat.owner.phone && (
                    <span className="text-xs text-gray-400 sm:ml-2">+{activeChat.owner.phone}</span>
                  )}
                  {activeChat.application && (
                    <div className="mt-1 flex flex-wrap items-center gap-2">
                      <span className="text-xs text-blue-600">
                        {chatLabel(activeChat)} · #{activeChat.application.id.slice(0, 8)}
                      </span>
                      <select
                        value={activeChat.application.status}
                        onChange={(event) => handleApplicationStatus(event.target.value)}
                        disabled={updatingApplication}
                        aria-label="Статус заявки"
                        className="h-11 rounded-xl border border-gray-200 bg-white px-2 text-xs text-gray-700 disabled:opacity-50"
                      >
                        {Object.entries(STATUS_LABELS).map(([value, label]) => (
                          <option key={value} value={value}>{label}</option>
                        ))}
                      </select>
                      {activeChat.application.assigned_manager_id === null ? (
                        <button
                          onClick={handleAssignApplication}
                          disabled={updatingApplication}
                          className="h-11 rounded-xl bg-blue-600 px-3 text-xs font-medium text-white disabled:opacity-50"
                        >
                          Взять в работу
                        </button>
                      ) : activeChat.application.assigned_manager_id === managerId ? (
                        <><button
                          onClick={() => {
                            if (!token || !activeChat.application) return;
                            const amount = window.prompt('Сумма полиса, ₽');
                            if (!amount || Number(amount) <= 0) return;
                            const policyDate = window.prompt('Дата полиса (ГГГГ-ММ-ДД)', new Date().toISOString().slice(0, 10));
                            if (!policyDate) return;
                            void api.supportCreateDeal({ user_id: activeChat.owner.id, product: activeChat.application.product, policy_amount: amount, policy_date: policyDate, application_id: activeChat.application.id }, token).then(() => { setWorkspaceView('deals'); });
                          }}
                          className="h-11 rounded-xl bg-emerald-600 px-3 text-xs font-medium text-white"
                        >Оформить сделку</button><span className="text-[11px] text-gray-400">Ответственный #{activeChat.application.assigned_manager_id}</span></>
                      ) : (<span className="text-[11px] text-gray-400">Ответственный #{activeChat.application.assigned_manager_id}</span>)}
                    </div>
                  )}
                </div>

                <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3">
                  {messages.length === 0 && (
                    <p className="text-center text-xs text-gray-400 mt-8">Сообщений пока нет</p>
                  )}
                  {messages.map((msg, index) => {
                    const fromMe = msg.role === 'support';
                    const showDay = index === 0
                      || managerDayLabel(messages[index - 1].created_at) !== managerDayLabel(msg.created_at);
                    return (
                      <Fragment key={msg.id}>
                        {showDay && (
                          <div className="flex items-center gap-3 py-1" aria-label={`Сообщения за ${managerDayLabel(msg.created_at)}`}>
                            <span className="h-px flex-1 bg-gray-200" />
                            <span className="text-[11px] font-medium text-gray-400">{managerDayLabel(msg.created_at)}</span>
                            <span className="h-px flex-1 bg-gray-200" />
                          </div>
                        )}
                        {msg.role === 'system' ? (
                          <div className="flex justify-center">
                          <div className="rounded-full bg-gray-200/70 px-3 py-1 text-[11px] text-gray-500">
                            {msg.body}
                            <span className="ml-2 text-gray-400">{fmtTime(msg.created_at)}</span>
                          </div>
                          </div>
                        ) : (
                          <div className={`group flex ${fromMe ? 'justify-end' : 'justify-start'}`}>
                            <div className={`flex items-end gap-1.5 max-w-[88%] md:max-w-[75%] ${fromMe ? 'flex-row-reverse' : ''}`}>
                              <div
                                className={`px-4 py-2.5 rounded-2xl ${
                                  fromMe
                                    ? 'bg-blue-500 text-white rounded-br-md'
                                    : 'bg-white text-gray-900 rounded-bl-md shadow-sm'
                                }`}
                              >
                                {msg.kind === 'file' && msg.file ? (
                                  <button
                                    onClick={() => handleDownload(msg.file!)}
                                    className="flex items-center gap-2 text-sm text-left underline underline-offset-2"
                                  >
                                    <Paperclip size={14} />
                                    <span className="break-all">{msg.file.name}</span>
                                  </button>
                                ) : (
                                  <p className="text-sm whitespace-pre-wrap">{msg.body}</p>
                                )}
                                <p className={`text-[10px] mt-1 ${fromMe ? 'text-blue-200' : 'text-gray-400'}`}>
                                  {fmtTime(msg.created_at)}
                                </p>
                              </div>
                              <button
                                onClick={() => handleDelete(msg.id)}
                                title="Удалить сообщение"
                                className="opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-opacity w-11 h-11 flex items-center justify-center text-gray-300 hover:text-red-500 flex-shrink-0"
                              >
                                <Trash2 size={14} />
                              </button>
                            </div>
                          </div>
                        )}
                      </Fragment>
                    );
                  })}
                  <div ref={bottomRef} />
                </div>

                <div className="px-2 sm:px-4 py-2 sm:py-3 bg-white border-t border-gray-100 relative flex-shrink-0">
                  {chatError && (
                    <p role="alert" className="mb-2 rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700">
                      {chatError}
                    </p>
                  )}
                  {showTemplates && templates.length > 0 && (
                    <div
                      ref={templatesRef}
                      className="absolute bottom-full left-4 right-4 mb-2 bg-white border border-gray-100 rounded-2xl shadow-xl overflow-hidden z-10"
                    >
                      <p className="px-4 pt-3 pb-1 text-[11px] font-semibold text-gray-400 uppercase tracking-wider">
                        Быстрые ответы
                      </p>
                      {templates.map((t) => (
                        <button
                          key={t}
                          onClick={() => {
                            setInput((current) => current.trim() ? `${current.trimEnd()} ${t}` : t);
                            setShowTemplates(false);
                          }}
                          className="min-h-11 w-full text-left px-4 py-2.5 text-sm text-gray-700 hover:bg-blue-50 hover:text-blue-700 transition-colors"
                        >
                          {t}
                        </button>
                      ))}
                    </div>
                  )}
                  <div className="flex items-center gap-2">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".jpg,.jpeg,.png,.pdf,.heic,image/jpeg,image/png,image/heic,application/pdf"
                      onChange={handleFileChange}
                      className="hidden"
                    />
                    <button
                      onClick={() => fileInputRef.current?.click()}
                      disabled={uploading || sending}
                      title="Добавить файл"
                      className="w-11 h-11 rounded-full flex items-center justify-center text-gray-400 hover:text-blue-500 hover:bg-blue-50 disabled:opacity-50 flex-shrink-0"
                    >
                      {uploading ? <span className="text-xs">…</span> : <Paperclip size={19} />}
                    </button>
                    <button
                      onClick={() => setShowTemplates((v) => !v)}
                      title="Быстрые ответы"
                      className={`w-11 h-11 rounded-full flex items-center justify-center transition-colors flex-shrink-0 ${
                        showTemplates ? 'text-blue-600 bg-blue-50' : 'text-gray-400 hover:text-blue-500 hover:bg-blue-50'
                      }`}
                    >
                      <Zap size={20} />
                    </button>
                    <input
                      type="text"
                      value={input}
                      onChange={(e) => setInput(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                      onPaste={handlePaste}
                      placeholder="Ответ клиенту..."
                      className="min-w-0 flex-1 h-11 px-3 sm:px-4 bg-gray-100 rounded-full text-sm placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-200"
                    />
                    <button
                      onClick={handleSend}
                      disabled={sending || uploading || !input.trim()}
                      className="w-11 h-11 bg-blue-500 rounded-full flex items-center justify-center text-white disabled:opacity-50 flex-shrink-0"
                    >
                      <Send size={16} />
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
        </>}
      </div>
    </div>
  );
}
