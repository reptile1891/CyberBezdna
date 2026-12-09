export const finales = {
  'surface-return': {
    title: 'Полная экспедиция завершена',
    message: 'Боевая оболочка отключена. Ручной доступ к ядру открыт. Убежище приняло твой сигнал с глубины −06.'
  }
} as const;

export type FinaleId = keyof typeof finales;
export const provisionalFinale: FinaleId = 'surface-return';
