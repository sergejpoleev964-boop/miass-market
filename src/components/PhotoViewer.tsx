import { useEffect, useState } from 'react';
import Modal from './Modal';

interface Props {
  photos: string[];
  onClose: () => void;
}

export default function PhotoViewer({ photos, onClose }: Props) {
  const [i, setI] = useState(0);
  const prev = () => setI((x) => (x - 1 + photos.length) % photos.length);
  const next = () => setI((x) => (x + 1) % photos.length);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (photos.length < 2) return;
      if (e.key === 'ArrowLeft') setI((x) => (x - 1 + photos.length) % photos.length);
      if (e.key === 'ArrowRight') setI((x) => (x + 1) % photos.length);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [photos.length]);

  const navBtn =
    'absolute top-1/2 -translate-y-1/2 cursor-pointer rounded-full border-0 bg-white/80 px-3 py-2 text-lg text-[#202938]';

  return (
    <Modal onClose={onClose} className="w-[min(620px,96vw)] !bg-black p-0">
      <div className="relative">
        <img src={photos[i]} alt="" className="block max-h-[80vh] w-full object-contain" />
        <button
          type="button"
          onClick={onClose}
          aria-label="Закрыть"
          className="absolute right-2 top-2 cursor-pointer rounded-lg border-0 bg-white/80 px-[10px] py-[6px] text-[#202938]"
        >
          ✕
        </button>
        {photos.length > 1 && (
          <>
            <button type="button" onClick={prev} aria-label="Назад" className={`${navBtn} left-2`}>
              ‹
            </button>
            <button type="button" onClick={next} aria-label="Вперёд" className={`${navBtn} right-2`}>
              ›
            </button>
            <span className="absolute bottom-2 left-1/2 -translate-x-1/2 rounded-md bg-black/60 px-2 py-[2px] text-xs text-white">
              {i + 1} / {photos.length}
            </span>
          </>
        )}
      </div>
    </Modal>
  );
}
