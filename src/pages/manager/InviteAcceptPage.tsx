import { useState } from 'react';
import { api, ApiError } from '../../api/client';

export default function InviteAcceptPage({ token }: { token: string }) {
  const [password, setPassword] = useState('');
  const [repeat, setRepeat] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const submit = async (event: React.FormEvent) => {
    event.preventDefault(); setError(null);
    if (password.length < 8) return setError('Пароль должен содержать минимум 8 символов.');
    if (password !== repeat) return setError('Пароли не совпадают.');
    try { await api.acceptSupportInvite(token, password); setDone(true); } catch (e) { setError(e instanceof ApiError ? e.message : 'Не удалось установить пароль.'); }
  };
  return <main className="grid min-h-screen place-items-center bg-slate-950 p-4 text-white"><form onSubmit={submit} className="w-full max-w-md rounded-3xl bg-slate-900 p-7 shadow-2xl"><p className="text-xs font-bold tracking-[.2em] text-blue-400">1СК · ПРИГЛАШЕНИЕ</p><h1 className="mt-2 text-2xl font-bold">Установите пароль</h1>{done ? <><p className="mt-4 rounded-xl bg-emerald-500/10 p-4 text-emerald-200">Пароль установлен. Теперь войдите в кабинет менеджера.</p><a href="/manager" className="mt-5 block rounded-xl bg-blue-600 p-3 text-center font-semibold">Перейти ко входу</a></> : <><p className="mt-2 text-sm text-slate-400">Одноразовая ссылка активирует учётную запись менеджера.</p><input required type="password" placeholder="Новый пароль (минимум 8 символов)" value={password} onChange={e => setPassword(e.target.value)} className="mt-5 h-12 w-full rounded-xl border border-white/10 bg-slate-800 px-4"/><input required type="password" placeholder="Повторите пароль" value={repeat} onChange={e => setRepeat(e.target.value)} className="mt-3 h-12 w-full rounded-xl border border-white/10 bg-slate-800 px-4"/>{error && <p className="mt-3 text-sm text-red-300">{error}</p>}<button className="mt-5 h-12 w-full rounded-xl bg-blue-600 font-semibold">Установить пароль</button></>}</form></main>;
}
