import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import type { User } from '@supabase/supabase-js';
import { createClient } from '@supabase/supabase-js';
import type { Listing } from '../types';
import Modal from './Modal';

const url = import.meta.env.VITE_SUPABASE_URL as string;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string;
const supabase = createClient(url, key);

const BUCKET = 'listing-photos';

async function compressImage(file: File, maxSide = 1280, quality = 0.82): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const w = Math.round(bitmap.width * scale);
  const h = Math.round(bitmap.height * scale);
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Не удалось обработать фото');
  ctx.drawImage(bitmap, 0, 0, w, h);
  bitmap.close();
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error('Не удалось обработать фото'))),
      'image/jpeg',
      quality,
    );
  });
}

async function uploadPhotos(userId: string, files: File[]): Promise<string[]> {
  const urls: string[] = [];
  try {
    for (const file of files) {
      const blob = await compressImage(file);
      const path = `${userId}/${crypto.randomUUID()}.jpg`;
      const { error } = await supabase.storage
        .from(BUCKET)
        .upload(path, blob, { contentType: 'image/jpeg', cacheControl: '31536000' });
      if (error) throw error;
      urls.push(supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl);
    }
  } catch (e) {
    await removePhotos(urls);
    throw e;
  }
  return urls;
}

async function removePhotos(urls: string[]): Promise<void> {
  const marker = `/${BUCKET}/`;
  const paths = urls
    .map((u) => {
      const i = u.indexOf(marker);
      return i === -1 ? '' : decodeURIComponent(u.slice(i + marker.length).split('?')[0]);
    })
    .filter(Boolean);
  if (paths.length > 0) {
    await supabase.storage.from(BUCKET).remove(paths);
  }
}

const CATS = {
  'Недвижимость': { subs: ['Квартиры', 'Дома', 'Комнаты', 'Гаражи', 'Участки'] },
  'Транспорт': { subs: ['Автомобили', 'Мотоциклы', 'Велосипеды', 'Запчасти'] },
  'Электроника': { subs: ['Телефоны', 'Ноутбуки', 'ТВ и аудио', 'Игры и приставки'] },
  'Бытовая техника': { subs: ['Холодильники', 'Стиральные машины', 'Плиты', 'Пылесосы', 'Климат'] },
  'Дом и сад': { subs: ['Мебель', 'Инструменты', 'Растения', 'Декор'] },
  'Одежда': { subs: ['Мужское', 'Женское', 'Детское', 'Обувь', 'Аксессуары'] },
  'Работа': { subs: ['Вакансии', 'Резюме', 'Подработка'] },
  'Услуги': { subs: ['Ремонт', 'Красота', 'Обучение', 'Грузоперевозки'] },
  'Животные': { subs: ['Кошки', 'Собаки', 'Птицы', 'Аквариум'] },
  'Прочее': { subs: ['Разное'] }
};

const inputCls = 'rounded-[9px] border border-[#ddd] p-[13px] text-base outline-none focus:border-[#1769d2]';
const btnCls = 'cursor-pointer rounded-[9px] border-0 bg-[#1769d2] p-[13px] text-base text-white';
const btnGhostCls = 'cursor-pointer rounded-[9px] border-0 bg-[#eef2f7] p-[13px] text-base text-[#3b4a5f]';

const MAX_PHOTOS = 4;
const catNames = Object.keys(CATS);

interface Props {
  user: User;
  onClose: () => void;
  onCreated: (listing: Listing) => void;
}

interface Picked {
  file: File;
  preview: string;
}

export default function ListingForm({ user, onClose, onCreated }: Props) {
  const [title, setTitle] = useState('');
  const [price, setPrice] = useState('');
  const [city, setCity] = useState('Миасс');
  const [category, setCategory] = useState(catNames[0]);
  const [sub, setSub] = useState(CATS[catNames[0] as keyof typeof CATS].subs[0]);
  const [photos, setPhotos] = useState<Picked[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const photosRef = useRef(photos);
  photosRef.current = photos;
  useEffect(() => () => photosRef.current.forEach((p) => URL.revokeObjectURL(p.preview)), []);

  function changeCategory(value: string) {
    setCategory(value);
    setSub(CATS[value as keyof typeof CATS]?.subs[0] ?? 'Разное');
  }

  function onPick(e: ChangeEvent<HTMLInputElement>) {
    const picked = Array.from(e.target.files ?? []).filter((f) => f.type.startsWith('image/'));
    e.target.value = '';
    const room = MAX_PHOTOS - photos.length;
    const add = picked.slice(0, room).map((file) => ({ file, preview: URL.createObjectURL(file) }));
    setError(picked.length > room ? `Можно добавить не больше ${MAX_PHOTOS} фото` : '');
    setPhotos((prev) => [...prev, ...add]);
  }

  function removePicked(index: number) {
    setPhotos((prev) => {
      URL.revokeObjectURL(prev[index].preview);
      return prev.filter((_, i) => i !== index);
    });
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!title.trim()) {
      setError('Укажите название');
      return;
    }
    setBusy(true);
    setError('');

    let urls: string[] = [];
    try {
      urls = await uploadPhotos(user.id, photos.map((p) => p.file));
    } catch (err) {
      setBusy(false);
      setError(`Не удалось загрузить фото: ${err instanceof Error ? err.message : 'ошибка'}`);
      return;
    }

    const { data, error: err } = await supabase
      .from('listings')
      .insert({
        user_id: user.id,
        title: title.trim(),
        price: price.trim() ? Number(price) : null,
        city: city.trim() || 'Миасс',
        category,
        sub,
        photos: urls,
      })
      .select()
      .single();
    setBusy(false);
    if (err) {
      await removePhotos(urls);
      setError(`Не удалось опубликовать: ${err.message}`);
      return;
    }
    onCreated(data as Listing);
    onClose();
  }

  const label = 'mb-1 mt-3 block text-sm text-[#5a6b82]';

  return (
    <Modal onClose={onClose} className="w-[min(420px,92vw)] p-[22px]">
      <h3 className="mb-0 mt-0 text-[18.72px] font-bold">Новое объявление</h3>
      <form onSubmit={submit}>
        <label className={label}>Что продаёте?</label>
        <input
          autoFocus
          className={`${inputCls} w-full`}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Например: Горный велосипед"
        />
        <label className={label}>Цена, ₽</label>
        <input
          className={`${inputCls} w-full`}
          type="number"
          min="0"
          value={price}
          onChange={(e) => setPrice(e.target.value)}
          placeholder="8000"
        />
        <label className={label}>Город</label>
        <input className={`${inputCls} w-full`} value={city} onChange={(e) => setCity(e.target.value)} />
        <label className={label}>Раздел</label>
        <select className={`${inputCls} w-full bg-white`} value={category} onChange={(e) => changeCategory(e.target.value)}>
          {catNames.map((n) => (
            <option key={n}>{n}</option>
          ))}
        </select>
        <label className={label}>Подкатегория</label>
        <select className={`${inputCls} w-full bg-white`} value={sub} onChange={(e) => setSub(e.target.value)}>
          {CATS[category as keyof typeof CATS].subs.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>

        <label className={label}>Фото (до {MAX_PHOTOS})</label>
        <div className="flex flex-wrap gap-2">
          {photos.map((p, i) => (
            <div key={p.preview} className="relative h-[72px] w-[72px]">
              <img src={p.preview} alt="" className="h-full w-full rounded-[9px] object-cover" />
              <button
                type="button"
                aria-label="Убрать фото"
                onClick={() => removePicked(i)}
                className="absolute -right-[6px] -top-[6px] cursor-pointer rounded-full border-0 bg-[#e74c3c] px-[6px] py-px text-xs text-white"
              >
                ✕
              </button>
            </div>
          ))}
          {photos.length < MAX_PHOTOS && (
            <label className="flex h-[72px] w-[72px] cursor-pointer items-center justify-center rounded-[9px] border border-dashed border-[#d5e2f5] bg-[#f7f9fc] text-[28px] text-[#1769d2]">
              ＋
              <input type="file" accept="image/*" multiple className="hidden" onChange={onPick} />
            </label>
          )}
        </div>

        {error && <p className="mb-0 mt-3 text-sm text-[#c0392b]">{error}</p>}
        <div className="mt-[18px] flex gap-[10px]">
          <button type="button" className={`${btnGhostCls} flex-1`} onClick={onClose} disabled={busy}>
            Отмена
          </button>
          <button type="submit" className={`${btnCls} flex-1`} disabled={busy}>
            {busy ? 'Публикуем...' : 'Опубликовать'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
