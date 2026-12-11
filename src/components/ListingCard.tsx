import { useState } from 'react';
import type { Listing } from '../types';
import PhotoViewer from './PhotoViewer';

const CATS_MAP: Record<string, { emoji: string; color: string; label: string }> = {
  'Недвижимость': { emoji: '🏠', color: 'bg-teal-100 text-teal-700', label: 'Недвижимость' },
  'Транспорт': { emoji: '🚗', color: 'bg-cyan-100 text-cyan-700', label: 'Транспорт' },
  'Электроника': { emoji: '📱', color: 'bg-blue-100 text-blue-700', label: 'Электроника' },
  'Бытовая техника': { emoji: '🧺', color: 'bg-orange-100 text-orange-700', label: 'Бытовая техника' },
  'Дом и сад': { emoji: '🛋️', color: 'bg-purple-100 text-purple-700', label: 'Дом и сад' },
  'Одежда': { emoji: '👕', color: 'bg-pink-100 text-pink-700', label: 'Одежда' },
  'Работа': { emoji: '💼', color: 'bg-amber-100 text-amber-700', label: 'Работа' },
  'Услуги': { emoji: '🛠️', color: 'bg-lime-100 text-lime-700', label: 'Услуги' },
  'Животные': { emoji: '🐾', color: 'bg-rose-100 text-rose-700', label: 'Животные' },
  'Прочее': { emoji: '📦', color: 'bg-gray-100 text-gray-700', label: 'Прочее' },
};

const formatPrice = (price: number | null) => {
  if (price === null || price === undefined) return 'Договорная';
  return `${Number(price).toLocaleString('ru-RU')} ₽`;
};

const getTimeAgo = (dateStr: string) => {
  const date = new Date(dateStr);
  const now = new Date();
  const diffDays = Math.floor((now.getTime() - date.getTime()) / (1000 * 3600 * 24));
  if (diffDays === 0) return 'Сегодня';
  if (diffDays === 1) return 'Вчера';
  return `${diffDays} дн. назад`;
};

interface Props {
  listing: Listing;
  isOwn: boolean;
  unread: number;
  onDelete: (listing: Listing) => void;
  onChat: (listing: Listing) => void;
}

export default function ListingCard({ listing, isOwn, unread, onDelete, onChat }: Props) {
  const photos = listing.photos ?? [];
  const [viewer, setViewer] = useState(false);
  const [favorite, setFavorite] = useState(false);
  
  const cat = CATS_MAP[listing.category] ?? CATS_MAP['Прочее'];
  const timeAgo = getTimeAgo(listing.created_at);

  return (
    <div className="relative overflow-hidden rounded-[16px] border border-white/40 bg-white/60 p-3 shadow-sm backdrop-blur-md transition hover:bg-white/80">
      <div className="flex gap-3">
        {/* Иконка или первое фото */}
        {photos.length > 0 ? (
          <button
            type="button"
            onClick={() => setViewer(true)}
            className="relative h-[80px] w-[80px] shrink-0 overflow-hidden rounded-[12px] border-0 bg-gray-100 p-0"
          >
            <img src={photos[0]} alt={listing.title} className="h-full w-full object-cover" />
            {photos.length > 1 && (
              <span className="absolute bottom-1 right-1 rounded bg-black/60 px-1 text-[10px] text-white">
                {photos.length}
              </span>
            )}
          </button>
        ) : (
          <div className={`flex h-[80px] w-[80px] shrink-0 items-center justify-center rounded-[12px] text-3xl ${cat.color}`}>
            {cat.emoji}
          </div>
        )}

        {/* Информация */}
        <div className="flex min-w-0 flex-1 flex-col justify-center">
          <div className="mb-1 flex items-start justify-between">
            <div className="flex flex-wrap gap-1">
              <span className="rounded-full bg-white/80 px-2 py-0.5 text-[11px] font-medium text-gray-600 shadow-sm">
                {cat.label}
              </span>
              <span className="rounded-full bg-white/80 px-2 py-0.5 text-[11px] font-medium text-gray-600 shadow-sm">
                Б/у
              </span>
            </div>
            
            <button
              type="button"
              onClick={() => setFavorite(!favorite)}
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white/80 text-gray-400 shadow-sm hover:text-red-500"
            >
              <svg xmlns="http://www.w3.org/2000/svg" fill={favorite ? "currentColor" : "none"} viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className={`h-4 w-4 ${favorite ? 'text-red-500' : ''}`}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12z" />
              </svg>
            </button>
          </div>

          <h3 className="truncate text-[15px] font-bold text-gray-900">{listing.title}</h3>
          <div className="text-[17px] font-bold text-[#1769d2]">{formatPrice(listing.price)}</div>
          
          <div className="mt-1 flex items-center gap-1 text-[12px] text-gray-500">
            <span className="truncate">{listing.city}</span>
            <span>·</span>
            <span className="shrink-0">{timeAgo}</span>
          </div>
        </div>
      </div>

      {/* Кнопки действий (появляются при наведении или если это твое объявление) */}
      <div className="mt-2 flex items-center justify-between border-t border-white/40 pt-2">
        {isOwn ? (
          <button
            onClick={() => onDelete(listing)}
            className="text-[12px] font-medium text-red-500 hover:underline"
          >
            Удалить
          </button>
        ) : (
          <button
            onClick={() => onChat(listing)}
            className="relative text-[12px] font-medium text-[#1769d2] hover:underline"
          >
            💬 Написать
            {unread > 0 && (
              <span className="absolute -right-4 -top-2 rounded-full bg-red-500 px-1.5 py-0.5 text-[10px] text-white">
                {unread}
              </span>
            )}
          </button>
        )}
      </div>

      {viewer && <PhotoViewer photos={photos} onClose={() => setViewer(false)} />}
    </div>
  );
}
