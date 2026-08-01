import { Fragment, useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, Paperclip, Send, Trash2, Zap } from 'lucide-react';
import { api, type ChatFile, type ChatMessage } from '../api/client';
import { createClientMessageId } from '../utils/clientMessageId';

interface ChatViewProps {
  chatId: string;
  title: string;
  accessToken: string;
  onBack?: () => void;
}

const dayFormatter = new Intl.DateTimeFormat('ru-RU', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
});

function formatDayLabel(iso: string): string {
  return dayFormatter.format(new Date(iso));
}

export default function ChatView({ chatId, title, accessToken, onBack }: ChatViewProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputText, setInputText] = useState('');
  const [sending, setSending] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [showTemplates, setShowTemplates] = useState(false);
  const [templates, setTemplates] = useState<string[]>([]);
  const bottomRef = useRef<HTMLDivElement>(null);
  const templatesRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const loadMessages = useCallback(async () => {
    try {
      const data = await api.listMessages(chatId, accessToken);
      // The API returns newest-first; the conversation reads oldest-first.
      setMessages([...data.messages].reverse());
      await api.markChatRead(chatId, data.messages[0]?.id ?? null, accessToken);
      setLoadError(null);
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : 'Не удалось загрузить сообщения');
    }
  }, [chatId, accessToken]);

  useEffect(() => {
    const initialLoad = window.setTimeout(loadMessages, 0);
    const timer = setInterval(loadMessages, 8000);
    return () => {
      window.clearTimeout(initialLoad);
      clearInterval(timer);
    };
  }, [loadMessages]);

  useEffect(() => {
    api.listTemplates('user').then((ts) => setTemplates(ts.map((t) => t.text))).catch(() => undefined);
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (templatesRef.current && !templatesRef.current.contains(e.target as Node)) {
        setShowTemplates(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const handleSend = async () => {
    const body = inputText.trim();
    if (!body || !accessToken || sending) return;
    setSending(true);
    setActionError(null);
    setInputText('');
    try {
      await api.sendMessage(chatId, body, accessToken, createClientMessageId());
      await loadMessages();
    } catch (error) {
      setInputText(body);
      setActionError(error instanceof Error ? error.message : 'Не удалось отправить сообщение');
    } finally {
      setSending(false);
    }
  };

  const handleDelete = async (messageId: string) => {
    if (!accessToken) return;
    setActionError(null);
    setMessages((prev) => prev.filter((m) => m.id !== messageId));
    try {
      await api.deleteMessage(chatId, messageId, accessToken);
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'Не удалось удалить сообщение');
      loadMessages();
    }
  };

  const uploadFile = useCallback(async (file: File) => {
    const extension = file.name.split('.').pop()?.toLowerCase();
    const mime = file.type;
    const allowedExtensions = ['jpg', 'jpeg', 'png', 'pdf', 'heic'];
    const allowedMimes = ['image/jpeg', 'image/png', 'application/pdf', 'image/heic'];
    if (
      (!extension || !allowedExtensions.includes(extension)) &&
      !allowedMimes.includes(mime)
    ) {
      setActionError('Недопустимый формат файла. Разрешены: jpg, png, pdf, heic');
      return;
    }
    if (file.size > 20_000_000) {
      setActionError('Файл превышает допустимый размер 20 МБ');
      return;
    }
    setUploading(true);
    setActionError(null);
    try {
      const uploaded = await api.uploadChatFile(chatId, file, accessToken);
      await api.sendFileMessage(chatId, uploaded.file_id, accessToken, createClientMessageId());
      await loadMessages();
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'Не удалось отправить файл');
    } finally {
      setUploading(false);
    }
  }, [chatId, accessToken, loadMessages]);

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const input = event.currentTarget;
    const file = input.files?.[0];
    if (!file || uploading) return;
    await uploadFile(file);
    input.value = '';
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
    setActionError(null);
    try {
      const response = await fetch(file.url, {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      if (!response.ok) throw new Error(`Не удалось скачать файл: ${response.status}`);
      const objectUrl = URL.createObjectURL(await response.blob());
      const link = document.createElement('a');
      link.href = objectUrl;
      link.download = file.name;
      link.click();
      URL.revokeObjectURL(objectUrl);
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'Не удалось скачать файл');
    }
  };

  const fmtTime = (iso: string) => {
    const d = new Date(iso);
    return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  };

  return (
    <div className="fixed inset-0 z-50 bg-gray-50 flex flex-col">
      {/* Header */}
      <div className="bg-white border-b border-gray-100 px-4 py-3 flex items-center gap-3">
        {onBack && (
          <button onClick={onBack} className="text-gray-500 hover:text-gray-700">
            <ArrowLeft size={20} />
          </button>
        )}
        <h2 className="text-sm font-semibold text-gray-900 flex-1">{title}</h2>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3">
        {loadError && (
          <div role="alert" className="flex items-center justify-between gap-3 rounded-xl bg-red-50 px-3 py-2 text-xs text-red-700">
            <span>{loadError}</span>
            <button onClick={loadMessages} className="font-semibold underline">Повторить</button>
          </div>
        )}
        {messages.map((m, index) => {
          const mine = m.role === 'user';
          const system = m.role === 'system';
          const showDay = index === 0
            || formatDayLabel(messages[index - 1].created_at) !== formatDayLabel(m.created_at);
          return (
            <Fragment key={m.id}>
              {showDay && (
                <div className="flex items-center gap-3 py-1" aria-label={`Сообщения за ${formatDayLabel(m.created_at)}`}>
                  <span className="h-px flex-1 bg-gray-200" />
                  <span className="text-[11px] font-medium text-gray-400">{formatDayLabel(m.created_at)}</span>
                  <span className="h-px flex-1 bg-gray-200" />
                </div>
              )}
              {system ? (
                <div className="flex justify-center">
                  <div className="rounded-full bg-gray-200/70 px-3 py-1 text-[11px] text-gray-500">
                    {m.body}
                    <span className="ml-2 text-gray-400">{fmtTime(m.created_at)}</span>
                  </div>
                </div>
              ) : (
                <div className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
                  <div
                    className={`group relative max-w-[75%] rounded-2xl px-4 py-2.5 text-sm shadow-sm ${
                      mine
                        ? 'bg-blue-600 text-white rounded-br-sm'
                        : 'bg-white text-gray-900 rounded-bl-sm border border-gray-100'
                    }`}
                  >
                    {m.kind === 'file' && m.file ? (
                      <button
                        onClick={() => handleDownload(m.file!)}
                        className="flex items-center gap-2 text-left underline underline-offset-2"
                      >
                        <Paperclip size={14} />
                        <span className="break-all">{m.file.name}</span>
                      </button>
                    ) : (
                      <p className="whitespace-pre-wrap break-words">{m.body}</p>
                    )}
                    <div className={`flex items-center gap-2 mt-1 ${mine ? 'justify-end' : 'justify-start'}`}>
                      <span className={`text-[10px] ${mine ? 'text-blue-200' : 'text-gray-400'}`}>
                        {fmtTime(m.created_at)}
                      </span>
                      {mine && (
                        <button
                          onClick={() => handleDelete(m.id)}
                          className="opacity-0 group-hover:opacity-100 transition-opacity text-blue-200 hover:text-white"
                        >
                          <Trash2 size={11} />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </Fragment>
          );
        })}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <div className="bg-white border-t border-gray-100 px-4 py-3 relative">
        {actionError && (
          <p role="alert" className="mb-2 rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700">{actionError}</p>
        )}
        {showTemplates && templates.length > 0 && (
          <div
            ref={templatesRef}
            className="absolute bottom-full left-4 right-4 mb-2 bg-white border border-gray-100 rounded-2xl shadow-xl overflow-hidden z-10"
          >
            <p className="px-4 pt-3 pb-1 text-[11px] font-semibold text-gray-400 uppercase tracking-wider">
              Шаблонные фразы
            </p>
            {templates.map((t) => (
              <button
                key={t}
                onClick={() => {
                  setInputText((current) => current.trim() ? `${current.trimEnd()} ${t}` : t);
                  setShowTemplates(false);
                }}
                className="w-full text-left px-4 py-2.5 text-sm text-gray-700 hover:bg-blue-50 hover:text-blue-700 transition-colors"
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
            title="Прикрепить файл"
            aria-label="Прикрепить файл"
            className="h-11 rounded-xl px-3 flex items-center gap-1.5 text-sm font-medium text-gray-600 hover:text-blue-600 hover:bg-blue-50 disabled:opacity-50"
          >
            {uploading ? <span className="text-xs">Загрузка…</span> : <><Paperclip size={19} /><span>Файл</span></>}
          </button>
          <button
            onClick={() => setShowTemplates((v) => !v)}
            title="Шаблонные фразы"
            className={`w-10 h-10 rounded-full flex items-center justify-center transition-colors ${
              showTemplates ? 'text-blue-600 bg-blue-50' : 'text-gray-400 hover:text-blue-500 hover:bg-blue-50'
            }`}
          >
            <Zap size={20} />
          </button>
          <input
            type="text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSend()}
            onPaste={handlePaste}
            placeholder="Написать сообщение..."
            className="flex-1 h-10 px-4 bg-gray-100 rounded-full text-sm placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-200"
          />
          <button
            onClick={handleSend}
            disabled={sending || uploading || !inputText.trim()}
            className="w-10 h-10 bg-blue-500 rounded-full flex items-center justify-center text-white disabled:opacity-50"
          >
            <Send size={16} />
          </button>
        </div>
      </div>
    </div>
  );
}
