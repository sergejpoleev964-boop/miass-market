import { useEffect, useState } from 'react';
import type { User } from '@supabase/supabase-js';

export interface InstallEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

let deferredPrompt: InstallEvent | null = null;
const listeners = new Set<(e: InstallEvent | null) => void>();

function emit() {
  listeners.forEach((l) => l(deferredPrompt));
}

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e: Event) => {
    e.preventDefault();
    deferredPrompt = e as InstallEvent;
    emit();
  });
  window.addEventListener('appinstalled', () => {
    deferredPrompt = null;
    emit();
  });
}

const KEY = 'miass_install_dismissed';
const WEEK = 7 * 24 * 60 * 60 * 1000;

function isStandalone(): boolean {
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

function recentlyDismissed(): boolean {
  try {
    const t = Number(localStorage.getItem(KEY));
    return t > 0 && Date.now() - t < WEEK;
  } catch {
    return false;
  }
}

const btnCls = 'cursor-pointer rounded-[9px] border-0 bg-[#1769d2] p-[13px] text-base text-white';
const btnGhostCls = 'cursor-pointer rounded-[9px] border-0 bg-[#eef2f7] p-[13px] text-base text-[#3b4a5f]';

export default function InstallPrompt({ user }: { user: User | null }) {
  const [deferred, setDeferred] = useState<InstallEvent | null>(deferredPrompt);
  const [visible, setVisible] = useState(false);
  const [showHelp, setShowHelp] = useState(false);
  const userId = user?.id ?? null;

  useEffect(() => {
    const handler = (e: InstallEvent | null) => setDeferred(e);
    listeners.add(handler);
    return () => { listeners.delete(handler); };
  }, []);

  useEffect(() => {
    if (!userId || isStandalone() || recentlyDismissed()) {
      setVisible(false);
      return;
    }
    const t = window.setTimeout(() => setVisible(true), 1500);
    return () => window.clearTimeout(t);
  }, [userId]);

  function dismiss() {
    try {
      localStorage.setItem(KEY, String(Date.now()));
    } catch {}
    setVisible(false);
  }

  async function install() {
    if (deferred) {
      await deferred.prompt();
      await deferred.userChoice;
      deferredPrompt = null;
      setDeferred(null);
      dismiss();
    } else {
      setShowHelp(true);
    }
  }

  if (!visible) return null;

  const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent);
  const help = isIOS
    ? 'Нажмите кнопку «Поделиться» (квадрат со стрелкой) внизу экрана и выберите «На экран «Домой»».'
    : 'Откройте меню браузера (⋮) и выберите «Добавить на главный экран» или «Установить приложение».';

  return (
    <div className="fixed inset-x-3 bottom-3 z-40 mx-auto max-w-[460px] rounded-[14px] bg-white p-4 shadow-[0_12px_40px_rgba(0,0,0,.25)]">
      <div className="flex items-start gap-3">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[10px] bg-[#1769d2] text-2xl text-white">
          🏙️
        </div>
        <div className="min-w-0 text-sm">
          <b className="block text-base">Добавить на главный экран?</b>
          <span className="text-[#5a6b82]">
            {showHelp ? help : 'Миасс Маркет будет открываться одним нажатием, как приложение.'}
          </span>
        </div>
      </div>
      <div className="mt-3 flex gap-[10px]">
        {showHelp ? (
          <button type="button" className={`${btnCls} flex-1`} onClick={dismiss}>
            Понятно
          </button>
        ) : (
          <>
            <button type="button" className={`${btnGhostCls} flex-1`} onClick={dismiss}>
              Позже
            </button>
            <button type="button" className={`${btnCls} flex-1`} onClick={install}>
              Добавить
            </button>
          </>
        )}
      </div>
    </div>
  );
}
