import { useMemo, useState } from 'react';

const PCTS = [15, 5, 3, 2, 1];
const COLORS = ['#6B4DFF', '#2D6BFF', '#00B3C6', '#00C48C', '#8A93A6'];

const fmt = (n: number) => Math.round(n).toLocaleString('ru-RU');

/** Калькулятор бонуса: ползунки + таблица по уровням + итог за сезон. */
export default function BonusCalculator() {
  const [friends, setFriends] = useState(5);
  const [price, setPrice] = useState(8000);
  const [depth, setDepth] = useState(2);

  const { rows, total } = useMemo(() => {
    const rows: { level: number; pct: number; people: number; bonus: number }[] = [];
    let people = friends;
    let total = 0;
    PCTS.forEach((pct, i) => {
      const bonus = (people * price * pct) / 100;
      total += bonus;
      rows.push({ level: i + 1, pct, people, bonus });
      people = people * depth;
    });
    return { rows, total };
  }, [friends, price, depth]);

  return (
    <section id="calc">
      <h2 className="px-1 pt-7 text-[17px] font-extrabold md:pt-11 md:text-2xl md:invisible md:h-0 md:pt-0 md:overflow-hidden">
        Посчитай свой бонус
        <small className="mt-1 block text-xs font-medium text-gray-500 md:text-[13.5px]">
          Двигай ползунки — смотри, сколько принесёт твоя сеть
        </small>
      </h2>
      <div className="mt-3 rounded-[22px] bg-white p-5 shadow-[0_1px_3px_rgba(16,24,40,0.06)] md:p-7">
        <div className="grid gap-3.5">
          <label className="block text-[12.5px] font-semibold text-gray-600">
            Лично приглашённых друзей
            <output className="float-right font-extrabold text-[#2D6BFF]">{friends}</output>
            <input type="range" min={0} max={30} value={friends} onChange={(e) => setFriends(+e.target.value)} className="mt-2 h-7 w-full accent-[#2D6BFF]" />
          </label>
          <label className="block text-[12.5px] font-semibold text-gray-600">
            Средняя цена полиса, ₽
            <output className="float-right font-extrabold text-[#2D6BFF]">{fmt(price)}</output>
            <input type="range" min={3000} max={40000} step={1000} value={price} onChange={(e) => setPrice(+e.target.value)} className="mt-2 h-7 w-full accent-[#2D6BFF]" />
          </label>
          <label className="block text-[12.5px] font-semibold text-gray-600">
            Каждый друг приводит ещё
            <output className="float-right font-extrabold text-[#2D6BFF]">{depth}</output>
            <input type="range" min={0} max={5} value={depth} onChange={(e) => setDepth(+e.target.value)} className="mt-2 h-7 w-full accent-[#2D6BFF]" />
          </label>
        </div>

        <table className="mt-4 w-full border-collapse text-[13px]">
          <thead>
            <tr>
              <th className="border-b border-gray-100 px-1.5 py-2 text-left text-[11px] uppercase tracking-wider text-gray-500">Уровень</th>
              <th className="border-b border-gray-100 px-1.5 py-2 text-left text-[11px] uppercase tracking-wider text-gray-500">Процент</th>
              <th className="border-b border-gray-100 px-1.5 py-2 text-right text-[11px] uppercase tracking-wider text-gray-500">Человек</th>
              <th className="border-b border-gray-100 px-1.5 py-2 text-right text-[11px] uppercase tracking-wider text-gray-500">Бонус</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.level}>
                <td className="border-b border-gray-50 px-1.5 py-2.5">{row.level} уровень</td>
                <td className="border-b border-gray-50 px-1.5 py-2.5">
                  <span className="inline-block min-w-[44px] rounded-lg px-2 py-1 text-center text-xs font-extrabold text-white" style={{ background: COLORS[row.level - 1] }}>
                    {row.pct}%
                  </span>
                </td>
                <td className="border-b border-gray-50 px-1.5 py-2.5 text-right tabular-nums">{fmt(row.people)}</td>
                <td className="border-b border-gray-50 px-1.5 py-2.5 text-right font-bold tabular-nums">{fmt(row.bonus)}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="mt-4 flex items-center justify-between rounded-2xl bg-gradient-to-br from-[#2D6BFF] to-[#00B3C6] px-5 py-4 text-white">
          <span className="text-[12.5px] opacity-90">Твой бонус за сезон</span>
          <b className="text-2xl font-black">+{fmt(total)}</b>
        </div>
        <p className="mt-2.5 text-center text-[10.5px] text-gray-400">
          Оценочный расчёт, если у всех в сети одинаковая активность
        </p>
      </div>
    </section>
  );
}
