const russian = {
  'sign-entry': 'ШЛЮЗ',
  'sign-depot': 'РЕМОНТНОЕ ДЕПО',
  'sign-rail': 'ПЛАТФОРМА',
  'sign-power': 'ПОДСТАНЦИЯ',
  'sign-vent': 'ВЕНТУЗЕЛ',
  'sign-arrow': 'К ВЫХОДУ',
  'sign-warden': 'ПОСТ ОХРАНЫ',
  'sign-archive': 'АРХИВ',
  'sign-trade': 'ТОРГОВЕЦ',
  'sign-clinic': 'КЛИНИКА',
  'sign-safe': 'БЕЗОПАСНАЯ ЗОНА',
  'slum-street': 'ПЕРЕУЛОК',
  'slum-market': 'РЫНОК',
  'slum-housing': 'ЖИЛОЙ БЛОК',
  'slum-utility': 'ТЕХЗОНА',
  'slum-surgery': 'ОПЕРАЦИОННАЯ',
  'mill-sign-assembly': 'СБОРОЧНЫЙ ЦЕХ',
  'mill-sign-foundry': 'ГОРЯЧАЯ ЗОНА',
  'mill-sign-control': 'ДИСПЕТЧЕРСКАЯ',
  'mill-sign-cargo': 'ГРУЗОВОЙ ЛИФТ',
  'mill-sign-core': 'ЯДРО ЗАВОДА',
  'rot-sign-lab': 'ЛАБОРАТОРИЯ',
  'rot-sign-quarantine': 'КАРАНТИН',
  'rot-sign-nest': 'СИГНАЛ 07',
  'rot-sign-flood': 'НАСОС НЕИСПРАВЕН',
  'rot-sign-core': 'ЛОЖЕ МАТЕРИ',
  'data-sign-server': 'ВЫЧИСЛИТЕЛЬНЫЙ ЗАЛ',
  'data-sign-archive': 'АРХИВ ЛИЧНОСТЕЙ',
  'data-sign-coolant': 'ОХЛАЖДЕНИЕ',
  'data-sign-link': 'УЗЕЛ СВЯЗИ',
  'data-sign-chorus': 'ПЛАТФОРМА ХОРА',
  'zero-sign-bridge': 'ПЕРЕХОД НАД РАЗЛОМОМ',
  'zero-sign-rings': 'КОНТУР СТАБИЛИЗАЦИИ',
  'zero-sign-lab': 'ИСПЫТАТЕЛЬНЫЙ ОТСЕК',
  'zero-sign-monolith': 'ОТСЕК МОНОЛИТОВ',
  'zero-sign-core': 'ЦЕНТРАЛЬНОЕ ЯДРО'
} as const;

export type SignId = keyof typeof russian;
export const signText = { ru: russian } satisfies Record<string, Record<SignId, string>>;
export type GameLanguage = keyof typeof signText;
export const defaultLanguage: GameLanguage = 'ru';
