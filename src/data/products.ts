export type ProductId = 'osago' | 'kasko' | 'property' | 'personal' | 'pds' | 'legal';

export interface ProductDefinition {
  id: ProductId;
  title: string;
  shortDescription: string;
  description: string;
  documents: string[];
  accent: string;
  icon: string;
}

export const products: ProductDefinition[] = [
  {
    id: 'osago',
    title: 'ОСАГО',
    shortDescription: 'Обязательное страхование автомобиля',
    description: 'Поможем подобрать предложение по ОСАГО и оформить полис вручную с менеджером клуба.',
    documents: ['Паспорт страхователя', 'Водительские удостоверения допущенных водителей', 'СТС или ПТС автомобиля'],
    accent: 'from-blue-600 to-cyan-500',
    icon: '🚗',
  },
  {
    id: 'kasko',
    title: 'КАСКО',
    shortDescription: 'Защита автомобиля от ущерба и угона',
    description: 'Сравним варианты добровольного страхования автомобиля с учётом нужных рисков и условий.',
    documents: ['Паспорт страхователя', 'Водительские удостоверения допущенных водителей', 'СТС или ПТС автомобиля', 'Дополнительные материалы по запросу менеджера'],
    accent: 'from-indigo-600 to-violet-500',
    icon: '🚙',
  },
  {
    id: 'property',
    title: 'Имущество',
    shortDescription: 'Страхование квартиры, дома и имущества',
    description: 'Подберём защиту недвижимости, ремонта и имущества от выбранных рисков.',
    documents: ['Паспорт страхователя', 'Документы на объект страхования', 'Фотографии или иные материалы по запросу менеджера'],
    accent: 'from-emerald-600 to-teal-500',
    icon: '🏠',
  },
  {
    id: 'personal',
    title: 'Личное страхование',
    shortDescription: 'Защита жизни и здоровья',
    description: 'Менеджер поможет выбрать программу защиты жизни и здоровья под вашу ситуацию.',
    documents: ['Паспорт страхователя', 'Анкета страхуемого', 'Дополнительные документы по запросу страховой компании'],
    accent: 'from-rose-600 to-pink-500',
    icon: '🛡️',
  },
  {
    id: 'pds',
    title: 'ПДС',
    shortDescription: 'Программа долгосрочных сбережений',
    description: 'Расскажем об условиях программы долгосрочных сбережений и передадим заявку менеджеру.',
    documents: ['Паспорт заявителя', 'Данные, необходимые для анкеты', 'Дополнительные документы по запросу менеджера'],
    accent: 'from-violet-600 to-purple-500',
    icon: '💰',
  },
  {
    id: 'legal',
    title: 'Юридические лица',
    shortDescription: 'Страховые решения для бизнеса',
    description: 'Соберём требования бизнеса и организуем ручной подбор подходящего страхового решения.',
    documents: ['Реквизиты организации', 'Документы представителя', 'Документы на объект страхования', 'Дополнительные материалы по запросу менеджера'],
    accent: 'from-cyan-700 to-blue-500',
    icon: '⚖️',
  },
];

export const productById = new Map(products.map((product) => [product.id, product]));
