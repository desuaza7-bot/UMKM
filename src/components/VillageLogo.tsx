import { useState } from 'react';

interface VillageLogoProps {
  className?: string;
}

export function VillageLogo({ className = 'w-11 h-11' }: VillageLogoProps) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        className={`${className} rounded-full bg-[#234B26] text-white flex items-center justify-center font-bold text-xs shrink-0`}
        aria-label="Logo Forum UMKM IKM Desa Tugu Selatan"
      >
        UMKM
      </div>
    );
  }

  return (
    <div
      className={`${className} rounded-full overflow-hidden bg-white border border-[#E5E0D0] shrink-0 flex items-center justify-center`}
    >
      <img
        src="/assets/aistudio/photo_5a8fa556.jpg"
        alt="Logo Forum UMKM IKM Desa Tugu Selatan"
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className="w-full h-full object-cover scale-[1.32]"
      />
    </div>
  );
}
