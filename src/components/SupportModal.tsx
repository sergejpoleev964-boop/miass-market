import type { User } from '@supabase/supabase-js';

export default function SupportModal({ user, onClose }: { user: User | null; onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-md rounded-[13px] bg-white p-6 shadow-xl">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="m-0 text-xl font-bold text-[#202938]">Поддержка</h3>
          <button type="button" onClick={onClose} className="cursor-pointer border-0 bg-transparent text-xl text-[#8a97a8]">✕</button>
        </div>
        <p className="mb-4 text-sm text-[#5a6b82]">
          Если у вас возникли вопросы или проблемы с работой сайта, напишите нам на почту:
        </p>
        <a
          href="mailto:sergejpoleev964@gmail.com"
          className="mb-6 block w-full rounded-[9px] bg-[#1769d2] py-3 text-center text-white no-underline hover:bg-[#125bb3]"
        >
          Написать в поддержку
        </a>
        {user && (
          <p className="m-0 text-center text-xs text-[#8a97a8]">
            Вы вошли как: {user.email}
          </p>
        )}
      </div>
    </div>
  );
}
