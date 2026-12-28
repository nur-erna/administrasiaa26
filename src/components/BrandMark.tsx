import { useState } from 'react';
import { SCHOOL_LOGO_IMAGE, SCHOOL_NAME, SCHOOL_UNIT } from '../config/constants';

interface BrandMarkProps {
  compact?: boolean;
  light?: boolean;
  size?: 'sm' | 'md';
}

export function BrandMark({ compact = false, light = false, size = 'sm' }: BrandMarkProps) {
  const [imgError, setImgError] = useState(false);

  const logoSizeClass = size === 'md' ? 'h-12 w-12' : light ? 'h-11 w-11' : 'h-10 w-10';

  return (
    <div className="flex items-center gap-3 shrink-0">
      {!imgError ? (
        <div
          className={`flex shrink-0 items-center justify-center overflow-hidden rounded-full ${logoSizeClass} ${
            light ? 'bg-white p-1 shadow-sm ring-1 ring-white/40' : 'bg-white'
          }`}
        >
          <img
            src={SCHOOL_LOGO_IMAGE}
            alt="Logo Yayasan Pesantren Islam Al Azhar - SMP Islam Al Azhar 26 Yogyakarta"
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
            className="h-full w-full object-contain"
          />
        </div>
      ) : (
        <div
          className={`flex shrink-0 items-center justify-center rounded-full border font-semibold ${logoSizeClass} ${
            light
              ? 'border-white/40 bg-white/15 text-white text-xs'
              : 'border-[#DCE2DE] bg-[#0E5A3E] text-white text-xs'
          }`}
        >
          AA
        </div>
      )}
      {!compact && (
        <div className="min-w-0 leading-tight">
          <div
            className={`truncate text-sm font-semibold tracking-tight ${
              light ? 'text-white drop-shadow-xs' : 'text-[#14231D]'
            }`}
          >
            {SCHOOL_NAME}
          </div>
          <div
            className={`truncate text-xs ${
              light ? 'text-white/90 drop-shadow-xs' : 'text-[#66756F]'
            }`}
          >
            {SCHOOL_UNIT} · Yogyakarta
          </div>
        </div>
      )}
    </div>
  );
}
