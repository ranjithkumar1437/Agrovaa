import React from 'react';

interface MandiMitraLogoProps {
  className?: string;
  size?: 'sm' | 'md' | 'lg';
}

const SIZE_CLASSES: Record<NonNullable<MandiMitraLogoProps['size']>, string> = {
  sm: 'h-10 w-10 sm:h-11 sm:w-11',
  md: 'h-12 w-12 sm:h-14 sm:w-14',
  lg: 'h-16 w-16 sm:h-20 sm:w-20',
};

/**
 * Circular agricultural emblem logo featuring a central modern green tractor,
 * golden wheat sheaves, and layered green crop fields & leaves.
 */
export const MandiMitraLogo: React.FC<MandiMitraLogoProps> = ({
  className = '',
  size = 'md',
}) => {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 128 128"
      aria-hidden="true"
      className={`shrink-0 select-none ${SIZE_CLASSES[size]} ${className}`}
    >
      <defs>
        <linearGradient id="mm-bg-grad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#ecfdf5" />
          <stop offset="100%" stopColor="#bbf7d0" />
        </linearGradient>
        <linearGradient id="mm-ring-grad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#166534" />
          <stop offset="100%" stopColor="#14532d" />
        </linearGradient>
        <linearGradient id="mm-wheat-grad" x1="0%" y1="100%" x2="0%" y2="0%">
          <stop offset="0%" stopColor="#d97706" />
          <stop offset="100%" stopColor="#fbbf24" />
        </linearGradient>
        <clipPath id="mm-inner-clip">
          <circle cx="64" cy="64" r="54" />
        </clipPath>
      </defs>

      {/* Outer circular emblem ring */}
      <circle cx="64" cy="64" r="62" fill="url(#mm-ring-grad)" />
      <circle cx="64" cy="64" r="57.5" fill="none" stroke="#fbbf24" strokeWidth="2.5" />
      <circle cx="64" cy="64" r="54" fill="url(#mm-bg-grad)" />

      {/* Rolling green crop fields inside circle */}
      <g clipPath="url(#mm-inner-clip)">
        <path
          d="M6 88 Q36 74 68 85 T122 82 L122 122 L6 122 Z"
          fill="#22c55e"
        />
        <path
          d="M6 96 Q44 84 82 95 T122 92 L122 122 L6 122 Z"
          fill="#15803d"
        />
        <path
          d="M10 106 Q54 96 118 108 L118 122 L10 122 Z"
          fill="#14532d"
        />
        {/* Crop row highlights */}
        <path
          d="M18 102 Q46 95 76 101"
          fill="none"
          stroke="#86efac"
          strokeWidth="2"
          strokeLinecap="round"
          opacity="0.7"
        />
        <path
          d="M50 110 Q82 104 110 111"
          fill="none"
          stroke="#4ade80"
          strokeWidth="2"
          strokeLinecap="round"
          opacity="0.65"
        />
      </g>

      {/* Left golden wheat stalk */}
      <g stroke="url(#mm-wheat-grad)" strokeLinecap="round">
        <path d="M27 86 Q19 60 29 33" fill="none" strokeWidth="2.5" />
        <ellipse cx="22" cy="70" rx="3.2" ry="6" transform="rotate(-30 22 70)" fill="#f59e0b" stroke="none" />
        <ellipse cx="29" cy="66" rx="3.2" ry="6" transform="rotate(20 29 66)" fill="#fbbf24" stroke="none" />
        <ellipse cx="21" cy="57" rx="3.2" ry="6" transform="rotate(-24 21 57)" fill="#f59e0b" stroke="none" />
        <ellipse cx="28" cy="53" rx="3.2" ry="6" transform="rotate(24 28 53)" fill="#fbbf24" stroke="none" />
        <ellipse cx="23" cy="44" rx="3" ry="5.5" transform="rotate(-15 23 44)" fill="#f59e0b" stroke="none" />
        <ellipse cx="30" cy="41" rx="3" ry="5.5" transform="rotate(26 30 41)" fill="#fbbf24" stroke="none" />
        <ellipse cx="29" cy="31" rx="2.6" ry="5" transform="rotate(12 29 31)" fill="#fcd34d" stroke="none" />
      </g>

      {/* Right golden wheat stalk */}
      <g stroke="url(#mm-wheat-grad)" strokeLinecap="round">
        <path d="M101 86 Q109 60 99 33" fill="none" strokeWidth="2.5" />
        <ellipse cx="106" cy="70" rx="3.2" ry="6" transform="rotate(30 106 70)" fill="#f59e0b" stroke="none" />
        <ellipse cx="99" cy="66" rx="3.2" ry="6" transform="rotate(-20 99 66)" fill="#fbbf24" stroke="none" />
        <ellipse cx="107" cy="57" rx="3.2" ry="6" transform="rotate(24 107 57)" fill="#f59e0b" stroke="none" />
        <ellipse cx="100" cy="53" rx="3.2" ry="6" transform="rotate(-24 100 53)" fill="#fbbf24" stroke="none" />
        <ellipse cx="105" cy="44" rx="3" ry="5.5" transform="rotate(15 105 44)" fill="#f59e0b" stroke="none" />
        <ellipse cx="98" cy="41" rx="3" ry="5.5" transform="rotate(-26 98 41)" fill="#fbbf24" stroke="none" />
        <ellipse cx="99" cy="31" rx="2.6" ry="5" transform="rotate(-12 99 31)" fill="#fcd34d" stroke="none" />
      </g>

      {/* Lower green leaves framing fields */}
      <path d="M64 114 C50 112 40 105 36 96 C47 97 57 103 64 114 Z" fill="#4ade80" />
      <path d="M64 114 C78 112 88 105 92 96 C81 97 71 103 64 114 Z" fill="#86efac" />

      {/* Modern green tractor centered */}
      <g>
        {/* Exhaust stack */}
        <rect x="73" y="45" width="3.5" height="12" rx="1.5" fill="#14532d" />
        <path d="M74 45 L79 42" stroke="#14532d" strokeWidth="2.5" strokeLinecap="round" />
        {/* Cab */}
        <path
          d="M44 43 L62 43 L66 60 L42 60 Z"
          fill="#15803d"
          stroke="#14532d"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        {/* Cab roof cap */}
        <rect x="42" y="40" width="22" height="4" rx="2" fill="#166534" />
        {/* Cab windshield */}
        <path d="M47 46 L60 46 L62.5 57 L45.5 57 Z" fill="#dcfce7" />
        {/* Engine hood */}
        <path
          d="M64 56 L86 58 Q90 58.5 90 63 L90 73 L41 73 L41 60 L64 60 Z"
          fill="#16a34a"
          stroke="#14532d"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        {/* Hood stripe accent */}
        <path d="M65 62 L86 63" stroke="#fbbf24" strokeWidth="2.5" strokeLinecap="round" />
        {/* Front grille */}
        <rect x="87" y="61" width="3" height="9" rx="1" fill="#bbf7d0" />
        {/* Rear large lugged wheel */}
        <circle cx="48" cy="76" r="13.5" fill="#0f172a" stroke="#1e293b" strokeWidth="2" />
        <circle cx="48" cy="76" r="6.5" fill="#fbbf24" />
        <circle cx="48" cy="76" r="2.5" fill="#14532d" />
        {/* Front wheel */}
        <circle cx="82" cy="79" r="9.5" fill="#0f172a" stroke="#1e293b" strokeWidth="1.5" />
        <circle cx="82" cy="79" r="4.5" fill="#fbbf24" />
        <circle cx="82" cy="79" r="1.8" fill="#14532d" />
      </g>
    </svg>
  );
};
