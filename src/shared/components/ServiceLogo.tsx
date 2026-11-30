import { useState } from 'react';

interface ServiceLogoProps {
  src?: string;
  alt: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<ServiceLogoProps['size']>, string> = {
  sm: 'h-9 w-9 rounded-lg text-xs',
  md: 'h-11 w-11 rounded-xl text-sm',
  lg: 'h-14 w-14 rounded-2xl text-base',
};

export function ServiceLogo({ src, alt, size = 'md', className = '' }: ServiceLogoProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const showFallback = !src || failedSrc === src;
  const initials = (alt || 'GP')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('') || 'GP';

  return (
    <div
      className={`shrink-0 overflow-hidden flex items-center justify-center border border-slate-200/80 dark:border-white/15 bg-white ${SIZE_CLASSES[size]} ${className}`}
    >
      {showFallback ? (
        <span className="font-bold text-[#2B2D31] bg-[#FFC93C]/30 w-full h-full flex items-center justify-center">
          {initials}
        </span>
      ) : (
        <img
          src={src}
          alt={alt}
          loading="lazy"
          onError={() => setFailedSrc(src)}
          className="h-full w-full object-contain p-1"
        />
      )}
    </div>
  );
}
