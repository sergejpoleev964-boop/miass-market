import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import type { User } from '@supabase/supabase-js';
import { CATS } from '../lib/categories';
import { removePhotos, uploadPhotos } from '../lib/photos';
import { supabase } from '../lib/supabase';
import { btnCls, btnGhostCls, inputCls } from '../lib/ui';
import type { Listing } from '../types';
import Modal from './Modal';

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
  const [sub, setSub] = useState(CATS[catNames[0]].subs[0]);
  const [condition, setCondition] = useState('');
  const [photos, setPhotos] = useState<Picked[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const photosRef = useRef(photos);
  photosRef.current = photos;
  useEffect(() => () => photosRef.current.forEach((p) => URL.revokeObjectURL(p.preview)), []);

  function changeCategory(value: string) {
    setCategory(value);
    setSub(CATS[value]?.subs[0] ?? 'Разное');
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
        condition: condition || null,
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
          {CATS[category].subs.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
        <label className={label}>Состояние</label>
        <select className={`${inputCls} w-full bg-white`} value={condition} onChange={(e) => setCondition(e.target.value)}>
          <option value="">Не указано</option>
          {['Новое', 'Отличное', 'Хорошее', 'Б/у', 'Аренда'].map((c) => (
            <option key={c}>{c}</option>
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
            <label className="flex h-[72px] w-[72px] cursor-pointer items-center justify-center rounded-[9px] border border-dashed border-[#d5e2f5] bg-[#f7f9fc] text-[28px] text-brand">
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
