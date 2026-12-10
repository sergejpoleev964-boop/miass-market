import { useEffect, type ReactNode } from 'react';

interface Props {
  onClose: () => void;
  className?: string;
  children: ReactNode;
}

export default function Modal({ onClose, className = '', children }: Props) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[rgba(10,20,35,.45)] p-3"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        className={`max-h-[92vh] overflow-auto rounded-[14px] bg-white shadow-[0_12px_40px_rgba(0,0,0,.25)] ${className}`}
      >
        {children}
      </div>
    </div>
  );
}
