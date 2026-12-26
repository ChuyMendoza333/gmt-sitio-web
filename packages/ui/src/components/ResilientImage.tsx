import { useEffect, useState } from 'react';
import { Wrench } from 'lucide-react';

export interface ResilientImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackTitle?: string;
  loading?: 'lazy' | 'eager';
}

export function ResilientImage({
  src,
  alt,
  className = '',
  fallbackTitle,
  loading = 'lazy',
}: ResilientImageProps) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (!src || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#0D1B2A] to-[#13263C] px-6 text-center text-[#94A3B8] ${className}`}
        role="img"
        aria-label={alt}
      >
        <Wrench className="mb-2 h-6 w-6 text-[#64748B]" aria-hidden="true" />
        <span className="max-w-xs text-xs font-medium leading-snug text-[#CBD5E1]">
          {fallbackTitle || alt}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading={loading}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
