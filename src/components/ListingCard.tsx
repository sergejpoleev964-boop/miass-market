import { useState } from 'react';
import { CATS } from '../lib/categories';
import { formatAgo, formatPrice } from '../lib/format';
import { catColor } from '../lib/theme';
import type { Listing } from '../types';
import PhotoViewer from './PhotoViewer';
import MapView from './MapView';
import Modal from './Modal';

interface Props {
  listing: Listing;
  isOwn: boolean;
  unread: number;
  isFav: boolean;
  onToggleFav: (listing: Listing) => void;
  onDelete: (listing: Listing) => void;
  onChat: (listing: Listing) => void;
}

const tagCls = 'rounded-full border border-white/60 bg-white/70 px-3 py-[3px] text-sm text-[#202938]';

export default function ListingCard({ listing, isOwn, unread, isFav, onToggleFav, onDelete, onChat }: Props) {
  const photos = listing.photos ?? [];
  const [viewer, setViewer] = useState(false);
  const [showMap, setShowMap] = useState(false);
  const color = catColor(listing.category);

  // Если координат нет, используем координаты Миасса по умолчанию
  const lat = listing.lat ?? 55.045;
  const lng = listing.lng ?? 60.105;

  return (
    <div
      className="relative rounded-[20px] border bg-white/55 p-4 backdrop-blur-sm"
      style={{ borderColor: color.border }}
    >
      <button
        type="button"
        onClick={() => onToggleFav(listing)}
        aria-label={isFav ? 'Убрать из избранного' : 'В избранное'}
        className="absolute right-3 top-3 flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border-0 bg-white/90 text-xl"
      >
        {isFav ? '❤️' : '🤍'}
      </button>

      <div className="flex gap-3">
        {photos.length > 0 ? (
          <button
            type="button"
            onClick={() => setViewer(true)}
            aria-label="Открыть фото"
            className="relative h-[68px] w-[68px] shrink-0 cursor-pointer overflow-hidden rounded-[14px] border-0 bg-transparent p-0"
          >
            <img src={photos[0]} alt={listing.title} loading="lazy" className="h-full w-full object-cover" />
            {photos.length > 1 && (
              <span className="absolute bottom-1 left-1 rounded bg-black/60 px-1 text-[11px] text-white">
                📷 {photos.length}
              </span>
            )}
          </button>
        ) : (
          <div
            className="flex h-[68px] w-[68px] shrink-0 items-center justify-center rounded-[14px] border text-[30px]"
            style={{ background: color.bg, borderColor: color.border }}
          >
            {CATS[listing.category]?.emoji ?? '📦'}
          </div>
        )}

        <div className="min-w-0 flex-1 pr-11">
          <div className="flex flex-wrap gap-[6px]">
            <span className={tagCls}>{listing.category}</span>
            {listing.condition && <span className={tagCls}>{listing.condition}</span>}
          </div>
          <h3 className="mb-0 mt-2 text-[18px] font-bold leading-tight">{listing.title}</h3>
          <div className="mt-1 text-[22px] font-bold text-brand">{formatPrice(listing.price)}</div>
          
          {/* Сделали город кликабельным для открытия карты */}
          <p className="m-0 mt-1 text-sm text-[#5a6b82]">
            <button 
              type="button" 
              onClick={() => setShowMap(true)} 
              className="cursor-pointer border-0 bg-transparent p-0 text-sm text-[#5a6b82] underline decoration-dotted hover:text-brand"
            >
              {listing.city}
            </button>
            {' · '} {formatAgo(listing.created_at)}
          </p>
        </div>
      </div>

      <div className="mt-3 flex gap-2">
        <button
          type="button"
          onClick={() => onChat(listing)}
          className="relative flex-1 cursor-pointer rounded-[14px] border-0 bg-brand px-3 py-[10px] text-sm text-white hover:brightness-[1.08]"
        >
          💬 {isOwn ? 'Сообщения по объявлению' : 'Написать продавцу'}
          {unread > 0 && (
            <span className="absolute -right-[6px] -top-[6px] rounded-[10px] bg-[#e74c3c] px-[6px] py-px text-xs text-white">
              {unread}
            </span>
          )}
        </button>
        {isOwn && (
          <button
            type="button"
            onClick={() => onDelete(listing)}
            className="cursor-pointer rounded-full border-0 bg-white/90 px-4 py-[10px] text-sm text-[#d93025]"
          >
            Удалить
          </button>
        )}
      </div>

      {viewer && <PhotoViewer photos={photos} onClose={() => setViewer(false)} />}
      
      {/* Модальное окно с картой */}
      {showMap && (
        <Modal onClose={() => setShowMap(false)} className="w-[min(500px,96vw)] p-4">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="m-0 text-lg font-bold">Где находится</h3>
            <button 
              type="button" 
              onClick={() => setShowMap(false)} 
              className="cursor-pointer border-0 bg-transparent text-xl text-gray-500"
            >
              ✕
            </button>
          </div>
          <MapView lat={lat} lng={lng} title={listing.title} />
          <p className="mt-2 text-center text-sm text-gray-500">{listing.city}</p>
        </Modal>
      )}
    </div>
  );
}
