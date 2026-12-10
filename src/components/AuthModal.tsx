import { useState, type FormEvent } from 'react';
import { supabase } from '../lib/supabase';
import { btnCls, btnGhostCls, inputCls } from '../lib/ui';
import Modal from './Modal';

interface Props {
  onClose: () => void;
}

export default function AuthModal({ onClose }: Props) {
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setInfo('');
    if (!email.trim() || password.length < 6) {
      setError('Введите email и пароль не короче 6 символов');
      return;
    }
    setBusy(true);
    if (mode === 'signin') {
      const { error: err } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
      setBusy(false);
      if (err) setError(err.message === 'Invalid login credentials' ? 'Неверный email или пароль' : err.message);
      else onClose();
    } else {
      const { data, error: err } = await supabase.auth.signUp({ email: email.trim(), password });
      setBusy(false);
      if (err) setError(err.message);
      else if (data.session) onClose();
      else setInfo('Мы отправили письмо для подтверждения. Перейдите по ссылке и затем войдите.');
    }
  }

  return (
    <Modal onClose={onClose} className="w-[min(420px,92vw)] p-[22px]">
      <h3 className="mb-0 mt-0 text-[18.72px] font-bold">
        {mode === 'signin' ? 'Вход' : 'Регистрация'}
      </h3>
      <form onSubmit={submit}>
        <label className="mb-1 mt-3 block text-sm text-[#5a6b82]">Email</label>
        <input
          type="email"
          autoComplete="email"
          className={`${inputCls} w-full`}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@example.com"
        />
        <label className="mb-1 mt-3 block text-sm text-[#5a6b82]">Пароль</label>
        <input
          type="password"
          autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
          className={`${inputCls} w-full`}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Не короче 6 символов"
        />
        {error && <p className="mb-0 mt-3 text-sm text-[#c0392b]">{error}</p>}
        {info && <p className="mb-0 mt-3 text-sm text-[#2a7a3b]">{info}</p>}
        <div className="mt-[18px] flex gap-[10px]">
          <button type="button" className={`${btnGhostCls} flex-1`} onClick={onClose}>
            Отмена
          </button>
          <button type="submit" className={`${btnCls} flex-1`} disabled={busy}>
            {busy ? '...' : mode === 'signin' ? 'Войти' : 'Зарегистрироваться'}
          </button>
        </div>
      </form>
      <button
        type="button"
        className="mt-4 w-full cursor-pointer border-0 bg-transparent p-0 text-sm text-brand"
        onClick={() => {
          setMode(mode === 'signin' ? 'signup' : 'signin');
          setError('');
          setInfo('');
        }}
      >
        {mode === 'signin' ? 'Нет аккаунта? Зарегистрироваться' : 'Уже есть аккаунт? Войти'}
      </button>
    </Modal>
  );
}
