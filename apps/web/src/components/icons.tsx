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

// The networks for sharing a level, as in the design.
export const LinkedInIcon = () => (
  <svg width={26} height={26} viewBox="0 0 24 24" aria-hidden="true" className="shrink-0">
    <rect x="2" y="2" width="20" height="20" rx="3" fill="currentColor" />
    <path d="M5.9 7.3a1.6 1.6 0 103.2 0a1.6 1.6 0 10-3.2 0M6.2 10h2.6v8H6.2zM11 10h2.5v1.2c.5-.8 1.5-1.4 2.8-1.4 2.2 0 2.7 1.5 2.7 3.4V18h-2.6v-4.2c0-1-.2-1.8-1.2-1.8s-1.6.7-1.6 1.8V18H11z" className="fill-surface" />
  </svg>
);
export const InstagramIcon = () => <Line size={26} width={2} d="M8 3h8a5 5 0 015 5v8a5 5 0 01-5 5H8a5 5 0 01-5-5V8a5 5 0 015-5M8 12a4 4 0 108 0a4 4 0 10-8 0M17.3 6.7h.01" />;
export const FacebookIcon = () => (
  <svg width={26} height={26} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className="shrink-0">
    <path d="M24 12a12 12 0 1 0-13.9 11.9v-8.4H7.1V12h3V9.4c0-3 1.8-4.7 4.5-4.7 1.3 0 2.7.2 2.7.2v3h-1.5c-1.5 0-2 .9-2 1.9V12h3.4l-.5 3.5h-2.9v8.4A12 12 0 0 0 24 12z" />
  </svg>
);
export const XIcon = () => (
  <svg width={22} height={22} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className="shrink-0">
    <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
  </svg>
);
