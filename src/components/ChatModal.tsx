import { useState, useEffect, useRef } from 'react';
import type { User } from '@supabase/supabase-js';
import { createClient } from '@supabase/supabase-js';
import type { Listing, Message } from '../types';

const supabase = createClient(
  import.meta.env.VITE_SUPABASE_URL as string,
  import.meta.env.VITE_SUPABASE_ANON_KEY as string
);

export default function ChatModal({
  listing,
  user,
  messages,
  onUpsert,
  onClose,
}: {
  listing: Listing;
  user: User;
  messages: Message[];
  onUpsert: (msgs: Message[]) => void;
  onClose: () => void;
}) {
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  const chatMessages = messages.filter((m) => m.listing_id === listing.id);
  const isSeller = listing.user_id === user.id;
  const buyerId = isSeller
    ? chatMessages.find((m) => m.buyer_id !== user.id)?.buyer_id
    : user.id;

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages.length]);

  const send = async () => {
    if (!text.trim() || !buyerId || sending) return;
    setSending(true);
    const newMsg = {
      listing_id: listing.id,
      buyer_id: buyerId,
      sender_id: user.id,
      text: text.trim(),
      read: false,
    };
    const { data, error } = await supabase.from('messages').insert(newMsg).select().single();
    if (!error && data) {
      onUpsert([data as Message]);
      setText('');
    } else {
      alert('Ошибка отправки: ' + (error?.message || 'неизвестно'));
    }
    setSending(false);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="flex h-[80vh] w-full max-w-md flex-col rounded-[13px] bg-white shadow-xl">
        <div className="flex items-center justify-between border-b p-4">
          <div>
            <h3 className="m-0 text-lg font-bold text-[#202938]">{listing.title}</h3>
            <p className="m-0 text-xs text-[#5a6b82]">{listing.price}</p>
          </div>
          <button type="button" onClick={onClose} className="cursor-pointer border-0 bg-transparent text-xl text-[#8a97a8]">✕</button>
        </div>
        
        <div className="flex-1 overflow-y-auto p-4">
          {chatMessages.length === 0 && (
            <p className="text-center text-sm text-[#8a97a8]">Начните диалог первым!</p>
          )}
          {chatMessages.map((m) => (
            <div key={m.id} className={`mb-3 flex ${m.sender_id === user.id ? 'justify-end' : 'justify-start'}`}>
              <div className={`max-w-[80%] rounded-lg p-3 text-sm ${m.sender_id === user.id ? 'bg-[#1769d2] text-white' : 'bg-[#eef2f7] text-[#202938]'}`}>
                {m.text}
              </div>
            </div>
          ))}
          <div ref={bottomRef} />
        </div>

        <div className="flex gap-2 border-t p-4">
          <input
            type="text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && send()}
            placeholder="Написать сообщение..."
            className="flex-1 rounded-lg border border-[#ddd] p-3 text-sm outline-none focus:border-[#1769d2]"
          />
          <button
            type="button"
            onClick={send}
            disabled={sending}
            className="cursor-pointer rounded-lg border-0 bg-[#1769d2] px-4 text-white disabled:opacity-50"
          >
            ➤
          </button>
        </div>
      </div>
    </div>
  );
}
