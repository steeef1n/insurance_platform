const partners = ['Ozon', 'Wildberries', 'Магнит', 'Пятёрочка', 'РЕСО', 'СОГАЗ', 'ВСК'];

/** Партнёры нового дизайна: чипсы «Куда тратить бонусы». */
export default function PartnersSection() {
  return (
    <section id="partners">
      <h2 className="px-1 pt-7 text-[17px] font-extrabold md:pt-11 md:text-2xl">
        Куда тратить бонусы
        <small className="mt-1 block text-xs font-medium text-gray-500 md:text-[13.5px]">
          Сертификаты и скидки у партнёров клуба
        </small>
      </h2>
      <div className="mt-3 flex flex-wrap gap-2">
        {partners.map((partner) => (
          <span
            key={partner}
            className="rounded-full bg-white px-4 py-2.5 text-xs font-semibold text-gray-600 shadow-[0_1px_3px_rgba(16,24,40,0.06)] md:px-[18px] md:text-[13px]"
          >
            {partner}
          </span>
        ))}
      </div>
    </section>
  );
}
