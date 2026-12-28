import React from "react";

export function ClearRxLogo({ className = "h-9 w-9" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="ClearRx logo"
    >
      <defs>
        <linearGradient id="clearrx-bg" x1="0" y1="0" x2="40" y2="40" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#1D4ED8" />
          <stop offset="100%" stopColor="#2563EB" />
        </linearGradient>
      </defs>
      {/* Precision clinical rounded squircle */}
      <rect width="40" height="40" rx="11" fill="url(#clearrx-bg)" />
      {/* Subtle inner highlight hairline */}
      <rect x="0.75" y="0.75" width="38.5" height="38.5" rx="10.25" stroke="white" strokeOpacity="0.18" strokeWidth="1.5" />
      {/* Minimal geometric medical cross + capsule notch */}
      <path
        d="M17 10.5C17 9.67157 17.6716 9 18.5 9H21.5C22.3284 9 23 9.67157 23 10.5V17H29.5C30.3284 17 31 17.6716 31 18.5V21.5C31 22.3284 30.3284 23 29.5 23H23V29.5C23 30.3284 22.3284 31 21.5 31H18.5C17.6716 31 17 30.3284 17 29.5V23H10.5C9.67157 23 9 22.3284 9 21.5V18.5C9 17.6716 9.67157 17 10.5 17H17V10.5Z"
        fill="white"
        fillOpacity="0.22"
      />
      {/* Crisp white precision check-pulse inside the cross */}
      <path
        d="M12.5 20.5L17.2 25.2L27.8 14.6"
        stroke="white"
        strokeWidth="3.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
