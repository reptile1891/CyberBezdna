export const finales = {
  'surface-return': {
    title: 'Полная экспедиция завершена',
    message: 'Ядро затихло. Обратный шлюз открылся, и убежище приняло твой сигнал с глубины −06.'
  }
} as const;

export type FinaleId = keyof typeof finales;
export const provisionalFinale: FinaleId = 'surface-return';
