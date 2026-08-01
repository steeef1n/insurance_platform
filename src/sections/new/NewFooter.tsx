import Logo from '../../components/Logo';

/** Футер нового дизайна. */
export default function NewFooter() {
  return (
    <footer className="mt-10 flex flex-col gap-4 border-t border-[#E2E6EE] pt-6 text-[13px] text-gray-500 md:mt-14 md:flex-row md:items-center md:justify-between">
      <div className="flex items-center gap-2.5 font-semibold text-[#131722]">
        <Logo height={32} />
        Страховой Клуб
      </div>
      <div className="flex flex-col gap-1 md:flex-row md:gap-5">
        <span>info@1sk.club</span>
        <span>Телефон: 89203080404</span>
        <span>поддержка 24/7</span>
      </div>
    </footer>
  );
}
