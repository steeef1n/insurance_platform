import { useState } from 'react';

interface Layer {
  pct: string;
  name: string;
  who: string;
  width: string;
  className: string;
  text: string;
}

const layers: Layer[] = [
  { pct: '15%', name: '1 уровень', who: '3 человека · личные', width: '62%', className: 'from-[#6B4DFF] to-[#2D6BFF] shadow-[0_8px_20px_rgba(107,77,255,0.3)]', text: '15% — 1 уровень. Личные приглашённые: максимальный процент с их полисов.' },
  { pct: '5%', name: '2 уровень', who: '9 человек · друзья друзей', width: '74%', className: 'from-[#2D6BFF] to-[#00B3C6] shadow-[0_8px_20px_rgba(0,179,198,0.28)]', text: '5% — 2 уровень. Друзья твоих друзей: сеть работает без тебя.' },
  { pct: '3%', name: '3 уровень', who: '27 человек · глубокая сеть', width: '86%', className: 'from-[#00B3C6] to-[#00C48C] shadow-[0_8px_20px_rgba(0,196,140,0.26)]', text: '3% — 3 уровень. Глубокая сеть: стабильные пассивные начисления.' },
  { pct: '2%', name: '4 уровень', who: '81 человек · широкая сеть', width: '95%', className: 'from-[#00C48C] to-[#7BD88F] shadow-[0_6px_16px_rgba(0,196,140,0.2)]', text: '2% — 4 уровень. Четвёртое поколение сети.' },
  { pct: '1%', name: '5 уровень', who: '243 человека · максимум', width: '100%', className: 'from-[#A6AEC0] to-[#8A93A6] shadow-[0_6px_14px_rgba(138,147,166,0.25)]', text: '1% — 5 уровень. Максимальная глубина. Честный предел.' },
];

const DEFAULT_TEXT = 'Это ты. Твоя сеть расширяется вниз: каждый уровень шире предыдущего. Нажми на слой — расскажем про его процент.';

/** Блок «Сеть растёт вглубь»: слои-башня уровней реферальной системы. */
export default function LevelsStack() {
  const [detail, setDetail] = useState(DEFAULT_TEXT);

  return (
    <section id="levels">
      <h2 className="px-1 pt-7 text-[17px] font-extrabold md:pt-11 md:text-2xl">
        Сеть растёт вглубь
        <small className="mt-1 block text-xs font-medium text-gray-500 md:text-[13.5px]">
          Каждый следующий слой шире — людей больше, процент меньше
        </small>
      </h2>
      <div className="mt-3 rounded-[22px] bg-white p-5 shadow-[0_1px_3px_rgba(16,24,40,0.06)] md:p-7">
        <div className="flex flex-col items-center gap-[7px]">
          <button
            onClick={() => setDetail(DEFAULT_TEXT)}
            className="w-[46%] cursor-pointer rounded-2xl bg-[#131722] px-4 py-3 text-center text-sm font-black tracking-widest text-white transition hover:translate-x-1.5"
          >
            ВЫ
          </button>
          <div className="text-[13px] text-gray-300">▼ расширяется</div>
          {layers.map((layer) => (
            <button
              key={layer.name}
              onClick={() => setDetail(layer.text)}
              style={{ width: layer.width }}
              className={`flex cursor-pointer items-center gap-3.5 rounded-2xl bg-gradient-to-r px-4 py-3 text-white transition hover:translate-x-1.5 ${layer.className}`}
            >
              <b className="text-[21px] font-black">{layer.pct}</b>
              <span className="text-[11.5px] opacity-90">{layer.name}</span>
              <span className="ml-auto text-right text-[11px] opacity-85">{layer.who}</span>
            </button>
          ))}
        </div>
        <div className="mt-4 min-h-[44px] rounded-[14px] bg-[#F6F8FF] px-4 py-3 text-center text-[12.5px] leading-relaxed text-gray-600">
          {detail}
        </div>
      </div>
    </section>
  );
}
