import { useMemo } from 'react';
import type { User } from '@supabase/supabase-js';
import type { Listing, Message } from '../types';
import Modal from './Modal';

interface Props {
  user: User;
  listings: Listing[];
  messages: Message[];
  onOpen: (listing: Listing, buyerId: string) => void;
  onClose: () => void;
}

interface Conv {
  key: string;
  listing: Listing;
  buyerId: string;
  buyerNo: number;
  last: Message;
  unread: number;
  isSeller: boolean;
}

export default function InboxModal({ user, listings, messages, onOpen, onClose }: Props) {
  const convs = useMemo(() => {
    const byId = new Map(listings.map((l) => [l.id, l]));
    const counters = new Map<string, number>();
    const map = new Map<string, Conv>();
    for (const m of messages) {
      const listing = byId.get(m.listing_id);
      if (!listing) continue;
      const key = `${m.listing_id}:${m.buyer_id}`;
      let c = map.get(key);
      if (!c) {
        const n = (counters.get(m.listing_id) ?? 0) + 1;
        counters.set(m.listing_id, n);
        c = {
          key,
          listing,
          buyerId: m.buyer_id,
          buyerNo: n,
          last: m,
          unread: 0,
          isSeller: listing.user_id === user.id,
        };
        map.set(key, c);
      }
      c.last = m;
      if (m.sender_id !== user.id && !m.read) c.unread += 1;
    }
    return Array.from(map.values()).sort((a, b) => b.last.created_at.localeCompare(a.last.created_at));
  }, [listings, messages, user.id]);

  return (
    <Modal onClose={onClose} className="w-[min(460px,94vw)] !overflow-hidden p-0">
      <div className="flex items-center justify-between bg-brand px-[18px] py-4 text-white">
        <h3 className="m-0 text-[17px] font-bold">Мои сообщения</h3>
        <button
          type="button"
          className="cursor-pointer rounded-lg border-0 bg-white/20 px-[10px] py-[6px] text-white"
          onClick={onClose}
          aria-label="Закрыть"
        >
          ✕
        </button>
      </div>
      <div className="h-[420px] max-h-[70vh] overflow-y-auto bg-[#f7f9fc] p-[14px]">
        {convs.length === 0 ? (
          <p className="m-0 text-sm text-[#8a97a8]">
            Сообщений пока нет. Нажмите «Написать продавцу» на любом объявлении.
          </p>
        ) : (
          <div className="flex flex-col gap-2">
            {convs.map((c) => (
              <button
                key={c.key}
                type="button"
                onClick={() => onOpen(c.listing, c.buyerId)}
                className="relative cursor-pointer rounded-xl border border-[#e2e8f0] bg-white p-3 text-left text-[#202938]"
              >
                <b className="block truncate pr-8 text-sm">{c.listing.title}</b>
                <span className="block text-xs text-[#8a97a8]">
                  {c.isSeller ? `Покупатель ${c.buyerNo}` : 'Вы покупатель'} · {new Date(c.last.created_at).toLocaleString('ru-RU', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
                </span>
                <span className="mt-1 block truncate text-[13px] text-[#5a6b82]">
                  {c.last.sender_id === user.id ? 'Вы: ' : ''}
                  {c.last.text}
                </span>
                {c.unread > 0 && (
                  <span className="absolute right-[10px] top-[10px] rounded-[10px] bg-[#e74c3c] px-[6px] py-px text-xs text-white">
                    {c.unread}
                  </span>
                )}
              </button>
            ))}
          </div>
        )}
      </div>
    </Modal>
  );
}
