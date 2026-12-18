interface ProductArtworkProps {
  variant: 'es-coklat' | 'kue-pengantin';
  className?: string;
}

export function ProductArtwork({ variant, className = 'w-full h-full' }: ProductArtworkProps) {
  if (variant === 'es-coklat') {
    return (
      <div
        className={`${className} bg-gradient-to-br from-[#3D2314] via-[#5A341E] to-[#2B170C] flex flex-col items-center justify-center p-4 text-center relative overflow-hidden`}
      >
        <svg viewBox="0 0 160 120" className="w-36 h-28 drop-shadow-md" aria-hidden="true">
          {/* Cup */}
          <path d="M52 38H108L100 104C99.5 107 97 109 94 109H66C63 109 60.5 107 60 104L52 38Z" fill="#FAF6EA" />
          {/* Chocolate Liquid */}
          <path d="M55 48H105L98.5 102C98 104.5 96 106 93.5 106H66.5C64 106 62 104.5 61.5 102L55 48Z" fill="#4B2816" />
          {/* Whipped Cream / Choco Foam */}
          <ellipse cx="80" cy="42" rx="27" ry="9" fill="#7A4628" />
          <ellipse cx="80" cy="39" rx="22" ry="7" fill="#9A5B37" />
          {/* Ice cubes */}
          <rect x="64" y="54" width="12" height="12" rx="2.5" fill="#FFFFFF" opacity="0.25" transform="rotate(-12 64 54)" />
          <rect x="82" y="58" width="11" height="11" rx="2.5" fill="#FFFFFF" opacity="0.22" transform="rotate(15 82 58)" />
          {/* Straw */}
          <path d="M90 14L84 44" stroke="#3DA34D" strokeWidth="4.5" strokeLinecap="round" />
          {/* Cup label */}
          <rect x="61" y="72" width="38" height="16" rx="3" fill="#FAF6EA" opacity="0.95" />
          <text x="80" y="83" textAnchor="middle" fontSize="6.5" fontWeight="800" fill="#3D2314">
            CKLTNESIA
          </text>
        </svg>
        <span className="mt-1 text-[11px] font-bold tracking-wide text-[#F3E5D0]">
          Es Coklat Kental &amp; Dingin
        </span>
      </div>
    );
  }

  return (
    <div
      className={`${className} bg-gradient-to-br from-[#FBF4E6] via-[#F7E8D0] to-[#EED5B4] flex flex-col items-center justify-center p-4 text-center relative overflow-hidden`}
    >
      <svg viewBox="0 0 160 120" className="w-36 h-28 drop-shadow-sm" aria-hidden="true">
        {/* Stand */}
        <ellipse cx="80" cy="106" rx="44" ry="6" fill="#C9A87C" />
        <rect x="74" y="96" width="12" height="10" fill="#B59264" />
        {/* Bottom Tier */}
        <rect x="42" y="72" width="76" height="24" rx="5" fill="#FFFDF8" stroke="#E0C39C" strokeWidth="1.5" />
        <path d="M42 80C50 86 58 78 66 82C74 86 82 78 90 82C98 86 106 78 118 82" stroke="#D97B8A" strokeWidth="2.5" fill="none" />
        {/* Top Tier */}
        <rect x="54" y="48" width="52" height="24" rx="5" fill="#FFF8EE" stroke="#E0C39C" strokeWidth="1.5" />
        <path d="M54 56C61 62 68 54 75 58C82 62 89 54 96 58C101 61 104 57 106 56" stroke="#3DA34D" strokeWidth="2" fill="none" />
        {/* Strawberries / Toppers */}
        <circle cx="72" cy="45" r="4.5" fill="#D94F5C" />
        <circle cx="88" cy="45" r="4.5" fill="#D94F5C" />
        <rect x="79" y="30" width="2.5" height="16" rx="1" fill="#E5A93B" />
        <circle cx="80.2" cy="27" r="3" fill="#F29F3D" />
      </svg>
      <span className="mt-1 text-[11px] font-bold tracking-wide text-[#5C3D22]">
        Kue Pengantin, Ultah &amp; Kue Basah
      </span>
    </div>
  );
}
