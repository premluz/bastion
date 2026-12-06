import type { SVGProps } from 'react';

// Hide the keyboard (2026-12-05, direct feedback: an icon that says "close the keyboard", not an X): a keyboard over a
// chevron pointing down, as iOS draws it. Neither Astryx's IconName set nor Heroicons has one, so it is built as an
// IconType component the way WaveformIcon is: 24x24 viewBox, currentColor, 1.5 stroke, round caps.
export function KeyboardDismissIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" {...props}>
      <rect x="3" y="3.5" width="18" height="11" rx="2" />
      <path d="M6.5 7h.01M10 7h.01M14 7h.01M17.5 7h.01M6.5 10h.01M17.5 10h.01M9.5 11h5" />
      <path d="m9 18 3 2.5 3-2.5" />
    </svg>
  );
}
