// Outline icons drawn with currentColor, so their states come from colour and opacity.
import type { SVGProps } from 'react';

type IconProps = SVGProps<SVGSVGElement>;
const base = { width: 20, height: 20, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.6, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true } as const;

export const GitHubIcon = (p: IconProps) => (
  <svg {...base} {...p} fill="currentColor" stroke="none"><path d="M12 2a10 10 0 0 0-3.16 19.49c.5.09.68-.22.68-.48v-1.7c-2.78.6-3.37-1.34-3.37-1.34-.45-1.16-1.11-1.47-1.11-1.47-.91-.62.07-.6.07-.6 1 .07 1.53 1.03 1.53 1.03.9 1.52 2.34 1.08 2.91.83.09-.65.35-1.09.63-1.34-2.22-.25-4.55-1.11-4.55-4.94 0-1.09.39-1.98 1.03-2.68-.1-.25-.45-1.27.1-2.65 0 0 .84-.27 2.75 1.02a9.56 9.56 0 0 1 5 0c1.91-1.29 2.75-1.02 2.75-1.02.55 1.38.2 2.4.1 2.65.64.7 1.03 1.59 1.03 2.68 0 3.84-2.34 4.68-4.57 4.93.36.31.68.92.68 1.85v2.74c0 .27.18.58.69.48A10 10 0 0 0 12 2Z"/></svg>
);
export const SunIcon = (p: IconProps) => (<svg {...base} {...p}><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>);
export const MoonIcon = (p: IconProps) => (<svg {...base} {...p}><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z"/></svg>);
export const PauseIcon = (p: IconProps) => (<svg {...base} {...p}><path d="M9 5v14M15 5v14"/></svg>);
export const PlayIcon = (p: IconProps) => (<svg {...base} {...p}><path d="M8 5.5v13l10.5-6.5Z"/></svg>);
export const ArrowIcon = (p: IconProps) => (<svg {...base} {...p}><path d="M5 12h14M13 6l6 6-6 6"/></svg>);
export const CopyIcon = (p: IconProps) => (<svg {...base} {...p}><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/></svg>);
export const CheckIcon = (p: IconProps) => (<svg {...base} {...p}><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>);
export const DocIcon = (p: IconProps) => (<svg {...base} {...p}><path d="M7 3h7l5 5v13H7z"/><path d="M14 3v5h5M10 13h6M10 17h6"/></svg>);
export const GateIcon = (p: IconProps) => (<svg {...base} {...p}><path d="M12 3 4 6v6c0 4.5 3.4 8.3 8 9 4.6-.7 8-4.5 8-9V6z"/><path d="m9 12 2 2 4-4"/></svg>);
export const ReviewIcon = (p: IconProps) => (<svg {...base} {...p}><circle cx="11" cy="11" r="6"/><path d="m20 20-4.5-4.5"/></svg>);
export const HandIcon = (p: IconProps) => (<svg {...base} {...p}><path d="M8 13V6.5a1.5 1.5 0 0 1 3 0V12M11 11V4.5a1.5 1.5 0 0 1 3 0V12M14 11.5V6a1.5 1.5 0 0 1 3 0v8a7 7 0 0 1-7 7h-.5a6 6 0 0 1-4.6-2.2L3 15.6a1.6 1.6 0 0 1 2.4-2l2.6 2.4"/></svg>);
export const WrenchIcon = (p: IconProps) => (<svg {...base} {...p}><path d="M14.7 6.3a4 4 0 0 0 5 5L21 13l-8 8-3-3 8-8-1.3-1.3a4 4 0 0 1-5-5L13 2l1.7 4.3Z" transform="translate(-2 0)"/></svg>);
export const BookIcon = (p: IconProps) => (<svg {...base} {...p}><path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M4 19V5M8 7h7"/></svg>);
export const PenIcon = (p: IconProps) => (<svg {...base} {...p}><path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m13.5 6.5 4 4"/></svg>);
