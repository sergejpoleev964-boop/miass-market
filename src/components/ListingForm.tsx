import { useState } from 'react';
import type { User } from '@supabase/supabase-js';
import { createClient } from '@supabase/supabase-js';
import type { Listing } from '../types';

const supabase = createClient(
  import.meta.env.VITE_SUPABASE_URL as string,
  import.meta.env.VITE_SUPABASE_ANON_KEY as string
);

const CATS = {
  'Недвижимость': ['Квартиры', 'Дома', 'Комнаты', 'Гаражи', 'Участки'],
  'Транспорт': ['Автомобили', 'Мотоциклы', 'Велосипеды', 'Запчасти'],
  'Электроника': ['Телефоны', 'Ноутбуки', 'ТВ и аудио', 'Игры и приставки'],
  'Бытовая техника': ['Холодильники', 'Стиральные машины', 'Плиты', 'Пылесосы', 'Климат'],
  'Дом и сад': ['Мебель', 'Инструменты', 'Растения', 'Декор'],
  'Одежда': ['Мужское', 'Женское', 'Детское', 'Обувь', 'Аксессуары'],
  'Работа': ['Вакансии', 'Резюме', 'Подработка'],
  'Услуги': ['Ремонт', 'Красота', 'Обучение', 'Грузоперевозки'],
  'Животные': ['Кошки', 'Собаки', 'Птицы', 'Аквариум'],
  'Прочее': ['Разное']
};

export default function ListingForm({
  user,
  onClose,
  onCreated,
}: {
  user: User;
  onClose: () => void;
  onCreated: (l: Listing) => void;
}) {
  const [title, setTitle] = useState('');
  const [price, setPrice] = useState('');
  const [city, setCity] = useState('Миасс');
  const [category, setCategory] = useState('Недвижимость');
  const [sub, setSub] = useState(CATS['Недвижимость'][0]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleCategoryChange = (cat: string) => {
    setCategory(cat);
    setSub(CATS[cat as keyof typeof CATS][0]);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    const { data, error: sbError } = await supabase
      .from('listings')
      .insert({
        title,
        price: price ? Number(price) : null,
        city,
        category,
        sub,
        user_id: user.id,
      })
      .select()
      .single();

    if (sbError) {
      setError(sbError.message);
    } else {
      onCreated(data as Listing);
      onClose();
    }
    setLoading(false);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-md rounded-[13px] bg-white p-6 shadow-xl">
        <h2 className="m-0 mb-4 text-xl font-bold text-[#202938]">Новое объявление</h2>
        <form onSubmit={handleSubmit} className="flex flex-col gap-3">
          <input
            type="text"
            placeholder="Название (например, Диван)"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
            className="rounded-lg border border-[#ddd] p-3 outline-none focus:border-[#1769d2]"
          />
          <input
            type="number"
            placeholder="Цена в рублях (оставьте пустым для 'Договорная')"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            className="rounded-lg border border-[#ddd] p-3 outline-none focus:border-[#1769d2]"
          />
          <input
            type="text"
            placeholder="Город"
            value={city}
            onChange={(e) => setCity(e.target.value)}
            required
            className="rounded-lg border border-[#ddd] p-3 outline-none focus:border-[#1769d2]"
          />

          <select
            value={category}
            onChange={(e) => handleCategoryChange(e.target.value)}
            className="rounded-lg border border-[#ddd] p-3 outline-none focus:border-[#1769d2]"
          >
            {Object.keys(CATS).map((cat) => (
              <option key={cat} value={cat}>{cat}</option>
            ))}
          </select>

          <select
            value={sub}
            onChange={(e) => setSub(e.target.value)}
            className="rounded-lg border border-[#ddd] p-3 outline-none focus:border-[#1769d2]"
          >
            {CATS[category as keyof typeof CATS].map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>

          {error && <p className="m-0 text-sm text-[#c0392b]">{error}</p>}

          <div className="mt-2 flex gap-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 cursor-pointer rounded-[9px] border-0 bg-[#eef2f7] py-3 text-[#3b4a5f]"
            >
              Отмена
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex-1 cursor-pointer rounded-[9px] border-0 bg-[#1769d2] py-3 text-white disabled:opacity-50"
            >
              {loading ? 'Публикация...' : 'Опубликовать'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
