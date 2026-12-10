import { useState, type FormEvent } from 'react';
import type { User } from '@supabase/supabase-js';
import { CATS } from '../lib/categories';
import { supabase } from '../lib/supabase';
import { btnCls, btnGhostCls, inputCls } from '../lib/ui';
import type { Listing } from '../types';
import Modal from './Modal';

interface Props {
  user: User;
  onClose: () => void;
  onCreated: (listing: Listing) => void;
}

const catNames = Object.keys(CATS);

export default function ListingForm({ user, onClose, onCreated }: Props) {
  const [title, setTitle] = useState('');
  const [price, setPrice] = useState('');
  const [city, setCity] = useState('Миасс');
  const [category, setCategory] = useState(catNames[0]);
  const [sub, setSub] = useState(CATS[catNames[0]].subs[0]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  function changeCategory(value: string) {
    setCategory(value);
    setSub(CATS[value]?.subs[0] ?? 'Разное');
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!title.trim()) {
      setError('Укажите название');
      return;
    }
    setBusy(true);
    setError('');
    const { data, error: err } = await supabase
      .from('listings')
      .insert({
        user_id: user.id,
        title: title.trim(),
        price: price.trim() ? Number(price) : null,
        city: city.trim() || 'Миасс',
        category,
        sub,
      })
      .select()
      .single();
    setBusy(false);
    if (err) {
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
        {error && <p className="mb-0 mt-3 text-sm text-[#c0392b]">{error}</p>}
        <div className="mt-[18px] flex gap-[10px]">
          <button type="button" className={`${btnGhostCls} flex-1`} onClick={onClose}>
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
