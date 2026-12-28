import React from 'react';

interface BrandMarkProps {
  size?: number;
  className?: string;
}

export const BrandMark: React.FC<BrandMarkProps> = ({ size = 36, className = '' }) => {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <circle cx="32" cy="32" r="31" fill="#181615" stroke="#C5A055" strokeWidth="1.5" />
      <circle cx="32" cy="32" r="26" stroke="#9E7C38" strokeWidth="0.75" strokeDasharray="2 3" opacity="0.8" />
      <path
        d="M17 45V20.5C17 19.6 18.1 19.2 18.7 19.9L32 36L45.3 19.9C45.9 19.2 47 19.6 47 20.5V45"
        stroke="url(#meroGold)"
        strokeWidth="3.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M13 45H21.5M42.5 45H51" stroke="#C5A055" strokeWidth="1.6" strokeLinecap="round" />
      <circle cx="32" cy="14" r="2.2" fill="#E5C882" />
      <circle cx="14" cy="28" r="1.3" fill="#C5A055" opacity="0.85" />
      <circle cx="50" cy="28" r="1.3" fill="#C5A055" opacity="0.85" />
      <circle cx="32" cy="48" r="1.6" fill="#C5A055" />
      <defs>
        <linearGradient id="meroGold" x1="17" y1="19" x2="47" y2="45" gradientUnits="userSpaceOnUse">
          <stop stopColor="#F0D89B" />
          <stop offset="0.5" stopColor="#C5A055" />
          <stop offset="1" stopColor="#9E7C38" />
        </linearGradient>
      </defs>
    </svg>
  );
};
