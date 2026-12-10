export default function AdSlot({ index }: { index: number }) {
  return (
    <div className="relative rounded-[13px] border border-dashed border-[#d5e2f5] p-[13px] text-center text-sm text-[#5a6b82]">
      <span className="absolute right-[10px] top-[8px] text-[11px] text-[#8a97a8]">Реклама</span>
      <div className="mt-4 mb-2">Здесь может быть ваша реклама</div>
      <a href="mailto:sergejpoleev964@gmail.com" className="inline-block rounded-[9px] bg-[#1769d2] px-4 py-2 text-white">
        Узнать подробности
      </a>
    </div>
  );
}
