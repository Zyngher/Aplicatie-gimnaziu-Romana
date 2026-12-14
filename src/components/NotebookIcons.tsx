export interface IconProps {
  size?: number;
  className?: string;
}

export interface StarIconProps extends IconProps {
  filled?: boolean;
}

const SVG_BASE = {
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  'aria-hidden': true,
  focusable: false,
};

/** Caiet cu creion/stilou — iconiță pentru Ortograme. */
export function PenNotebookIcon({ size = 20, className }: IconProps) {
  return (
    <svg width={size} height={size} className={className} {...SVG_BASE}>
      <path d="M5 4h11a2 2 0 0 1 2 2v14H7a2 2 0 0 1-2-2V4z" />
      <path d="M8.5 9h5.5" />
      <path d="M8.5 13h4" />
      <path d="M14.5 16.5l5-5a1.5 1.5 0 0 1 2.1 2.1l-5 5-2.6.5z" />
    </svg>
  );
}

/** Săgeți opuse — iconiță pentru Sinonime și Antonime. */
export function SwapArrowsIcon({ size = 20, className }: IconProps) {
  return (
    <svg width={size} height={size} className={className} {...SVG_BASE}>
      <path d="M4 9h14" />
      <path d="M14 5l4 4-4 4" />
      <path d="M20 15H6" />
      <path d="M10 11l-4 4 4 4" />
    </svg>
  );
}

/** Carte deschisă — iconiță pentru Literatură. */
export function OpenBookIcon({ size = 20, className }: IconProps) {
  return (
    <svg width={size} height={size} className={className} {...SVG_BASE}>
      <path d="M2 5.5A2.5 2.5 0 0 1 4.5 3H12v16H4.5A2.5 2.5 0 0 0 2 21.5z" />
      <path d="M22 5.5A2.5 2.5 0 0 0 19.5 3H12v16h7.5A2.5 2.5 0 0 1 22 21.5z" />
      <path d="M6 8h3" />
      <path d="M15 8h3" />
    </svg>
  );
}

/** Căsuță — iconiță pentru butonul Acasă. */
export function HomeIcon({ size = 16, className }: IconProps) {
  return (
    <svg width={size} height={size} className={className} {...SVG_BASE}>
      <path d="M3 10.5L12 3l9 7.5" />
      <path d="M5.5 9.5V20a1 1 0 0 0 1 1h11a1 1 0 0 0 1-1V9.5" />
      <path d="M10 21v-5.5a2 2 0 0 1 4 0V21" />
    </svg>
  );
}

/** Siluetă profil — iconiță pentru bara de cont. */
export function UserIcon({ size = 16, className }: IconProps) {
  return (
    <svg width={size} height={size} className={className} {...SVG_BASE}>
      <circle cx="12" cy="8" r="3.5" />
      <path d="M5 20a7 7 0 0 1 14 0" />
    </svg>
  );
}

/** Lacăt — iconiță pentru seturi/teme sau emote-uri blocate. */
export function LockIcon({ size = 16, className }: IconProps) {
  return (
    <svg width={size} height={size} className={className} {...SVG_BASE}>
      <rect x="5" y="11" width="14" height="9.5" rx="2.5" />
      <path d="M8.5 11V7.5a3.5 3.5 0 0 1 7 0V11" />
      <circle cx="12" cy="15.75" r="1" fill="currentColor" stroke="none" />
    </svg>
  );
}

/** Stea cu 5 colțuri — completat 100% / sticker deblocat. */
export function StarIcon({ size = 16, className, filled = false }: StarIconProps) {
  return (
    <svg
      width={size}
      height={size}
      className={className}
      {...SVG_BASE}
      fill={filled ? 'currentColor' : 'none'}
    >
      <path d="M12 2.8l2.7 5.5 6.1.9-4.4 4.3 1 6.1L12 16.7l-5.4 2.9 1-6.1L3.2 9.2l6.1-.9z" />
    </svg>
  );
}

/** Scânteie — iconiță pentru butonul Emoji-uri. */
export function SparkleIcon({ size = 16, className }: IconProps) {
  return (
    <svg width={size} height={size} className={className} {...SVG_BASE}>
      <path
        d="M11 3l1.7 4.8L17.5 9.5l-4.8 1.7L11 16l-1.7-4.8L4.5 9.5l4.8-1.7z"
        fill="currentColor"
        fillOpacity="0.18"
      />
      <path d="M19 15l.7 2 2 .7-2 .7-.7 2-.7-2-2-.7 2-.7z" />
    </svg>
  );
}
