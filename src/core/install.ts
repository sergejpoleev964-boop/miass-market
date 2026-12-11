export interface InstallEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

let deferred: InstallEvent | null = null;
const listeners = new Set<(e: InstallEvent | null) => void>();

function emit() {
  listeners.forEach((l) => l(deferred));
}

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e: Event) => {
    e.preventDefault();
    deferred = e as InstallEvent;
    emit();
  });
  window.addEventListener('appinstalled', () => {
    deferred = null;
    emit();
  });
}

export function getDeferredPrompt(): InstallEvent | null {
  return deferred;
}

export function clearDeferredPrompt() {
  deferred = null;
  emit();
}

export function subscribePrompt(l: (e: InstallEvent | null) => void): () => void {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
}
