import type { Listing } from '../types';

const formatPrice = (price: string | number | null) => {
  if (price === null || price === undefined || price === '') return 'Договорная';
  return `${Number(price).toLocaleString('ru-RU')} ₽`;
};

export default function ListingCard({
  listing,
  isOwn,
  unread,
  onDelete,
  onChat,
}: {
  listing: Listing;
  isOwn: boolean;
  unread: number;
  onDelete: (l: Listing) => void;
  onChat: (l: Listing) => void;
}) {
  return (
    <div className="relative flex flex-col justify-between rounded-[13px] bg-white p-[18px] shadow-sm">
      {isOwn && (
        <button
          onClick={() => onDelete(listing)}
          className="absolute right-3 top-3 cursor-pointer rounded-lg border-0 bg-[#ffe2e2] px-2 py-1 text-xs text-[#c0392b]"
        >
          Удалить
        </button>
      )}
      
      <div>
        <div className="mb-2 text-4xl">📦</div>
        <h3 className="mb-1 mt-2 text-lg font-bold text-[#202938]">{listing.title}</h3>
        <div className="text-xl font-bold text-[#1769d2]">{formatPrice(listing.price)}</div>
        <p className="mt-2 text-sm text-[#5a6b82]">📍 {listing.city}</p>
        <span className="mt-2 inline-block rounded-md bg-[#eef2f7] px-2 py-1 text-xs text-[#5a6b82]">
          {listing.category} · {listing.sub}
        </span>
      </div>

      <div className="mt-4">
        {!isOwn ? (
          <button
            onClick={() => onChat(listing)}
            className="relative w-full cursor-pointer rounded-[9px] border-0 bg-[#1769d2] py-2 text-sm text-white hover:bg-[#125bb3]"
          >
            💬 Написать продавцу
            {unread > 0 && (
              <span className="absolute -right-1 -top-1 rounded-full bg-[#e74c3c] px-1.5 py-0.5 text-[10px] text-white">
                {unread}
              </span>
            )}
          </button>
        ) : (
          <div className="w-full rounded-[9px] bg-[#f3f5f8] py-2 text-center text-sm text-[#8a97a8]">
            Ваше объявление
          </div>
        )}
      </div>
    </div>
  );
}
