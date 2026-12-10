import { ADS, SHOW_AD_PLACEHOLDER, adMailto } from '../lib/config';

interface Props {
  // Номер места: рекламы в ADS чередуются по кругу
  index: number;
}

export default function AdSlot({ index }: Props) {
  const wrap = 'relative rounded-[13px] border border-dashed border-[#d5e2f5] bg-white p-[18px]';
  const label = 'absolute right-[10px] top-[8px] text-[11px] text-[#8a97a8]';

  if (ADS.length > 0) {
    const ad = ADS[index % ADS.length];
    return (
      <a
        href={ad.url}
        target="_blank"
        rel="sponsored noopener noreferrer"
        className={`${wrap} flex items-center gap-4 text-inherit no-underline`}
      >
        <span className={label}>Реклама</span>
        {ad.image && <img src={ad.image} alt="" className="h-16 w-16 shrink-0 rounded-[9px] object-cover" />}
        <div className="min-w-0">
          <b className="block text-base text-[#202938]">{ad.title}</b>
          <span className="block text-sm text-[#5a6b82]">{ad.text}</span>
        </div>
      </a>
    );
  }

  if (!SHOW_AD_PLACEHOLDER) return null;

  return (
    <div className={`${wrap} text-center`}>
      <span className={label}>Реклама</span>
      <b className="block text-base text-[#202938]">Здесь может быть ваша реклама</b>
      <span className="mb-3 block text-sm text-[#5a6b82]">Покажем её жителям Миасса и окрестностей</span>
      <a
        href={adMailto()}
        className="inline-block rounded-[9px] bg-brand px-4 py-[10px] text-sm text-white no-underline hover:brightness-[1.08]"
      >
        Разместить рекламу
      </a>
    </div>
  );
}
