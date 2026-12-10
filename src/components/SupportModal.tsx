import { useState } from 'react';
import type { User } from '@supabase/supabase-js';
import { SUPPORT_EMAIL } from '../lib/config';
import { btnCls, btnGhostCls } from '../lib/ui';
import Modal from './Modal';

interface Props {
  user: User | null;
  onClose: () => void;
}

export default function SupportModal({ user, onClose }: Props) {
  const [text, setText] = useState('');
  const [copied, setCopied] = useState(false);

  function sendMail() {
    const subject = encodeURIComponent('Поддержка Миасс Маркет');
    const footer = user?.email ? `\n\n---\nМой аккаунт: ${user.email}` : '';
    const body = encodeURIComponent(`${text.trim()}${footer}`);
    window.location.href = `mailto:${SUPPORT_EMAIL}?subject=${subject}&body=${body}`;
  }

  async function copyEmail() {
    try {
      await navigator.clipboard.writeText(SUPPORT_EMAIL);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt('Скопируйте адрес:', SUPPORT_EMAIL);
    }
  }

  return (
    <Modal onClose={onClose} className="w-[min(420px,92vw)] p-[22px]">
      <h3 className="mb-0 mt-0 text-[18.72px] font-bold">Поддержка</h3>
      <p className="mb-0 mt-3 text-sm text-[#5a6b82]">
        Проблема с объявлением, чатом или входом? Напишите нам — ответим на почту.
      </p>
      <p className="mb-0 mt-3 break-all text-base">
        <a href={`mailto:${SUPPORT_EMAIL}`} className="text-brand">
          {SUPPORT_EMAIL}
        </a>
      </p>
      <label className="mb-1 mt-3 block text-sm text-[#5a6b82]">Ваше сообщение</label>
      <textarea
        className="min-h-[110px] w-full rounded-[9px] border border-[#ddd] p-[13px] text-base outline-none focus:border-brand"
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="Опишите, что случилось"
      />
      <div className="mt-[18px] flex gap-[10px]">
        <button type="button" className={`${btnGhostCls} flex-1`} onClick={copyEmail}>
          {copied ? 'Скопировано' : 'Копировать email'}
        </button>
        <button type="button" className={`${btnCls} flex-1`} onClick={sendMail}>
          Написать письмо
        </button>
      </div>
      <button
        type="button"
        className="mt-3 w-full cursor-pointer border-0 bg-transparent p-0 text-sm text-[#8a97a8]"
        onClick={onClose}
      >
        Закрыть
      </button>
    </Modal>
  );
}
