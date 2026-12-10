import { useEffect, useMemo, useRef, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import { formatPrice, formatTime } from '../lib/format';
import { supabase } from '../lib/supabase';
import { btnCls } from '../lib/ui';
import type { Listing, Message } from '../types';
import Modal from './Modal';

interface Props {
  listing: Listing;
  user: User;
  messages: Message[];
  onUpsert: (rows: Message[]) => void;
  onClose: () => void;
}

export default function ChatModal({ listing, user, messages, onUpsert, onClose }: Props) {
  const isOwner = listing.user_id === user.id;
  // Покупатель сразу попадает в свой диалог, продавец сначала выбирает собеседника
  const [buyerId, setBuyerId] = useState<string | null>(isOwner ? null : user.id);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const bodyRef = useRef<HTMLDivElement>(null);

  const forListing = useMemo(() => messages.filter((m) => m.listing_id === listing.id), [messages, listing.id]);
  const thread = useMemo(
    () => (buyerId ? forListing.filter((m) => m.buyer_id === buyerId) : []),
    [forListing, buyerId],
  );
  const unreadInThread = useMemo(
    () => thread.filter((m) => m.sender_id !== user.id && !m.read),
    [thread, user.id],
  );

  // Список покупателей для продавца
  const buyers = useMemo(() => {
    const map = new Map<string, { last: Message; unread: number }>();
    for (const m of forListing) {
      const prev = map.get(m.buyer_id);
      const unread = (prev?.unread ?? 0) + (m.sender_id !== user.id && !m.read ? 1 : 0);
      map.set(m.buyer_id, { last: m, unread });
    }
    return Array.from(map.entries());
  }, [forListing, user.id]);

  // Отмечаем входящие прочитанными, пока диалог открыт
  useEffect(() => {
    if (!buyerId || unreadInThread.length === 0) return;
    const rows = unreadInThread.map((m) => ({ ...m, read: true }));
    supabase.rpc('mark_read', { p_listing: listing.id, p_buyer: buyerId }).then(({ error: err }) => {
      if (!err) onUpsert(rows);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [unreadInThread.length, buyerId, listing.id]);

  useEffect(() => {
    const el = bodyRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [thread.length, buyerId]);

  async function send() {
    const t = text.trim();
    if (!t || !buyerId || sending) return;
    setSending(true);
    setError('');
    const { data, error: err } = await supabase
      .from('messages')
      .insert({ listing_id: listing.id, buyer_id: buyerId, sender_id: user.id, text: t })
      .select()
      .single();
    setSending(false);
    if (err) {
      setError(`Не удалось отправить: ${err.message}`);
      return;
    }
    onUpsert([data as Message]);
    setText('');
  }

  const buyerIndex = (id: string) => buyers.findIndex(([b]) => b === id) + 1;

  return (
    <Modal onClose={onClose} className="w-[min(460px,94vw)] !overflow-hidden p-0">
      <div className="flex items-center justify-between bg-brand px-[18px] py-4 text-white">
        <div className="flex min-w-0 items-center gap-2">
          {isOwner && buyerId && (
            <button
              type="button"
              className="cursor-pointer rounded-lg border-0 bg-white/20 px-[10px] py-[6px] text-white"
              onClick={() => setBuyerId(null)}
              aria-label="Назад к списку диалогов"
            >
              ←
            </button>
          )}
          <div className="min-w-0">
            <h3 className="m-0 truncate text-[17px] font-bold">{listing.title}</h3>
            <small className="block font-normal opacity-80">
              {isOwner && buyerId ? `Покупатель ${buyerIndex(buyerId)} · ` : ''}
              {listing.city} · {formatPrice(listing.price)}
            </small>
          </div>
        </div>
        <button
          type="button"
          className="ml-2 cursor-pointer rounded-lg border-0 bg-white/20 px-[10px] py-[6px] text-white"
          onClick={onClose}
          aria-label="Закрыть чат"
        >
          ✕
        </button>
      </div>

      {isOwner && !buyerId ? (
        <div className="h-[320px] overflow-y-auto bg-[#f7f9fc] p-[14px]">
          {buyers.length === 0 ? (
            <p className="m-0 text-sm text-[#8a97a8]">Пока никто не написал по этому объявлению.</p>
          ) : (
            <div className="flex flex-col gap-2">
              {buyers.map(([id, info], i) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setBuyerId(id)}
                  className="relative cursor-pointer rounded-xl border border-[#e2e8f0] bg-white p-3 text-left text-[#202938]"
                >
                  <b className="block text-sm">Покупатель {i + 1}</b>
                  <span className="block truncate text-[13px] text-[#5a6b82]">{info.last.text}</span>
                  {info.unread > 0 && (
                    <span className="absolute right-[10px] top-[10px] rounded-[10px] bg-[#e74c3c] px-[6px] py-px text-xs text-white">
                      {info.unread}
                    </span>
                  )}
                </button>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div ref={bodyRef} className="flex h-[320px] flex-col gap-2 overflow-y-auto bg-[#f7f9fc] p-[14px]">
          {thread.length === 0 ? (
            <p className="m-0 text-sm text-[#8a97a8]">Сообщений пока нет. Напишите первым — продавец увидит его в своём аккаунте.</p>
          ) : (
            thread.map((m) => {
              const mine = m.sender_id === user.id;
              return (
                <div
                  key={m.id}
                  className={`max-w-[78%] break-words rounded-xl px-3 py-[9px] text-sm leading-[1.4] ${
                    mine
                      ? 'self-end rounded-br-[4px] bg-brand text-white'
                      : 'self-start rounded-bl-[4px] border border-[#e2e8f0] bg-white'
                  }`}
                >
                  {m.text}
                  <span className="mt-[3px] block text-[11px] opacity-60">{formatTime(m.created_at)}</span>
                </div>
              );
            })
          )}
        </div>
      )}

      <div className="bg-white px-[18px] pb-[10px] text-xs text-[#8a97a8]">
        🔒 Номера скрыты. Общайтесь здесь — собеседник увидит сообщение в своём аккаунте.
        {error && <div className="mt-1 text-[#c0392b]">{error}</div>}
      </div>

      {buyerId && (
        <form
          className="flex gap-2 border-t border-[#eef2f7] bg-white p-3"
          onSubmit={(e) => {
            e.preventDefault();
            void send();
          }}
        >
          <input
            className="min-w-0 flex-1 rounded-[9px] border border-[#ddd] p-[10px] text-[15px] outline-none focus:border-brand"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Написать сообщение..."
            maxLength={2000}
          />
          <button type="submit" className={`${btnCls} !px-4 !py-[10px]`} disabled={sending || !text.trim()}>
            ➤
          </button>
        </form>
      )}
    </Modal>
  );
}
