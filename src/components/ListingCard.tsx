import { CATS } from '../lib/categories';
import { formatPrice } from '../lib/format';
import { btnCls } from '../lib/ui';
import type { Listing } from '../types';

interface Props {
  listing: Listing;
  isOwn: boolean;
  unread: number;
  onDelete: (listing: Listing) => void;
  onChat: (listing: Listing) => void;
}

export default function ListingCard({ listing, isOwn, unread, onDelete, onChat }: Props) {
  return (
    <div className="relative rounded-[13px] bg-white p-[18px]">
      {isOwn && (
        <button
          type="button"
          title="Удалить"
          aria-label="Удалить объявление"
          className="absolute right-[10px] top-[10px] cursor-pointer rounded-lg border-0 bg-[#eef2f7] px-[9px] py-1 text-sm text-[#8a97a8] hover:bg-[#ffe2e2] hover:text-[#c0392b]"
          onClick={() => onDelete(listing)}
        >
          ✕
        </button>
      )}
      <div className="text-[40px] leading-normal">{CATS[listing.category]?.emoji ?? '📦'}</div>
      <h3 className="my-2 text-[18.72px] font-bold">{listing.title}</h3>
      <div className="text-[21px] font-bold text-brand">{formatPrice(listing.price)}</div>
      <p className="my-[6px] text-[#5a6b82]">📍 {listing.city}</p>
      <span className="mt-1 inline-block rounded-md bg-[#eef2f7] px-[7px] py-[2px] text-xs text-[#5a6b82]">
        {listing.category} · {listing.sub}
      </span>
      <button type="button" className={`${btnCls} relative mt-3 w-full !p-[10px] !text-sm`} onClick={() => onChat(listing)}>
        💬 {isOwn ? 'Сообщения по объявлению' : 'Написать продавцу'}
        {unread > 0 && (
          <span className="absolute -right-[6px] -top-[6px] rounded-[10px] bg-[#e74c3c] px-[6px] py-px text-xs text-white">
            {unread}
          </span>
        )}
      </button>
    </div>
  );
}
