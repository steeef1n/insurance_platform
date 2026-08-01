import { useEffect, useState } from 'react';

interface NewHeroProps {
  onOpenAuth: () => void;
}

/** Hero нового дизайна: «Собери свою сеть — собирай бонусы» + count-up +1000. */
export default function NewHero({ onOpenAuth }: NewHeroProps) {
  const [value, setValue] = useState(0);

  useEffect(() => {
    const t0 = performance.now();
    let raf = 0;
    const tick = (t: number) => {
      const p = Math.min((t - t0) / 1300, 1);
      setValue(Math.round(1000 * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <section className="relative mt-3 overflow-hidden rounded-[28px] bg-gradient-to-br from-[#2D6BFF] to-[#00B3C6] px-6 py-7 text-white shadow-[0_18px_40px_rgba(0,179,198,0.3)] md:mt-4 md:grid md:grid-cols-[1.2fr_1fr] md:items-center md:gap-10 md:rounded-[32px] md:px-14 md:py-14">
      <div>
        <h1 className="text-[26px] font-extrabold leading-[1.2] md:text-[42px]">
          Собери свою сеть&nbsp;—<br />собирай бонусы
        </h1>
        <p className="mt-4 hidden max-w-[420px] text-[15.5px] leading-relaxed opacity-90 md:block">
          Оформляйте полисы у ведущих страховых компаний и получайте бонусы
          с каждого оформления в вашей реферальной сети — до 5 уровней вглубь.
        </p>
        <button
          onClick={onOpenAuth}
          className="mt-6 h-[52px] w-full rounded-2xl bg-white px-8 text-[15px] font-extrabold text-[#0090A0] transition hover:-translate-y-0.5 md:mt-7 md:w-auto"
        >
          Войти по номеру телефона
        </button>
      </div>
      <div className="mt-5 flex items-center gap-3.5 md:mt-0 md:justify-end">
        <b className="mega-shine relative text-[56px] font-black tracking-tight text-white [text-shadow:0_4px_18px_rgba(0,0,0,0.2)] md:text-[104px]">
          +{value.toLocaleString('ru-RU')}
        </b>
        <span className="max-w-[130px] rounded-xl bg-white/20 px-3 py-2 text-[11.5px] leading-snug md:max-w-[160px] md:text-[13px]">
          бонусов за каждое оформление в сети
        </span>
      </div>
    </section>
  );
}
