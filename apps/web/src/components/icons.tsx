type IconProps = { size?: number; width?: number; className?: string };

function Line({ d, size = 20, width = 2.25, className }: IconProps & { d: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={`shrink-0 ${className ?? ""}`}>
      <path d={d} />
    </svg>
  );
}

export const BackIcon = (p: IconProps) => <Line d="M15 5l-7 7 7 7" {...p} className={`rtl:-scale-x-100 ${p.className ?? ""}`} />;
export const CloseIcon = (p: IconProps) => <Line d="M5 5l14 14M19 5L5 19" {...p} />;
export const ChevronDownIcon = (p: IconProps) => <Line d="M5 9l7 7 7-7" {...p} />;
export const CheckIcon = (p: IconProps) => <Line d="M5 12.5l4.5 4.5L19 7.5" {...p} />;
export const UploadIcon = (p: IconProps) => <Line d="M12 16V4M7 9l5-5 5 5M4 16v3a1 1 0 001 1h14a1 1 0 001-1v-3" {...p} />;

export const GlobeIcon = (p: IconProps) => <Line d="M3 12a9 9 0 1018 0a9 9 0 10-18 0M3 12h18M12 3c2.5 2.5 3.8 5.5 3.8 9s-1.3 6.5-3.8 9c-2.5-2.5-3.8-5.5-3.8-9S9.5 5.5 12 3z" {...p} />;

export function BoltIcon({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" className="shrink-0 fill-eye">
      <path d="M13 2L4.5 13.5H11L10 22l9-12h-6.5z" />
    </svg>
  );
}
