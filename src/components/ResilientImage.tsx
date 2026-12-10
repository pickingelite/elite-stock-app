import { useState } from 'react';
import { ImageOff } from 'lucide-react';

interface ResilientImageProps {
  src: string;
  alt: string;
  className?: string;
}

export function ResilientImage({ src, alt, className = '' }: ResilientImageProps) {
  const [hasError, setHasError] = useState(false);

  if (hasError || !src) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex flex-col items-center justify-center gap-3 bg-neutral-100 dark:bg-[#141414] border border-neutral-200 dark:border-neutral-800 text-neutral-500 dark:text-neutral-400 p-6 text-center ${className}`}
      >
        <ImageOff className="w-7 h-7 stroke-[1.5]" aria-hidden="true" />
        <span className="text-xs font-medium max-w-xs leading-relaxed">{alt}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      loading="lazy"
      onError={() => setHasError(true)}
      className={className}
    />
  );
}
