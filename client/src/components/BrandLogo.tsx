import React from 'react';

interface BrandLogoProps {
  className?: string;
  showName?: boolean;
  nameClassName?: string;
}

export function BrandLogo({
  className = 'h-9 w-9',
  showName = false,
  nameClassName = 'text-sm font-semibold text-white',
}: BrandLogoProps) {
  return (
    <span className="flex items-center gap-3 min-w-0">
      <img src="/cfx-logo.png" alt="CFX" className={`${className} shrink-0 object-contain`} />
      {showName && (
        <span className={nameClassName}>Cross-Border FX</span>
      )}
    </span>
  );
}
