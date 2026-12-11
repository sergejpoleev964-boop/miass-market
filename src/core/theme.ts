export const CAT_COLORS: Record<string, { bg: string; border: string }> = {
  'Недвижимость': { bg: '#cfe9dc', border: '#7fc4a3' },
  'Транспорт': { bg: '#cfe3ea', border: '#7fb6c4' },
  'Электроника': { bg: '#cdd8f5', border: '#8da4e6' },
  'Бытовая техника': { bg: '#f1d8cc', border: '#e3a58a' },
  'Дом и сад': { bg: '#d9d0f0', border: '#a994e0' },
  'Одежда': { bg: '#f3d0dc', border: '#e48fab' },
  'Работа': { bg: '#e8e0c8', border: '#c9b36d' },
  'Услуги': { bg: '#d5e0e8', border: '#8fa8b8' },
  'Животные': { bg: '#efe0cc', border: '#cfa36f' },
  'Прочее': { bg: '#e0e0e6', border: '#a9a9b8' },
};

export function catColor(category: string): { bg: string; border: string } {
  return CAT_COLORS[category] ?? CAT_COLORS['Прочее'];
}
