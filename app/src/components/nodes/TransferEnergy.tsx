import { useId } from 'react';
import styles from './TransferEnergy.module.css';

// Heat haze, borrowed from the chat sweep's warped plasma (chatSweepGlsl) but in SVG, so a card in the thread needs no
// WebGL context. SVG filter attributes cannot read CSS custom properties, so the field's numbers live here.
// One octave and a low frequency: the edge ripples like liquid rather than fraying (a second octave read as noise).
const HAZE = { frequency: '0.03 0.07', drift: '0.03 0.07; 0.04 0.09; 0.03 0.07', octaves: 1, scale: 5 } as const;
const SURGE = { frequency: '0.022', drift: '0.022; 0.03; 0.022', octaves: 1, scale: 12 } as const;
const DRIFT_DURATION = '3.2s';
// Generous filter regions: the burst scales well past its own box before the filter samples it.
const REGION = { x: '-100%', y: '-100%', width: '300%', height: '300%' } as const;

function Warp({ id, field }: { id: string; field: typeof HAZE | typeof SURGE }) {
  return <filter id={id} {...REGION} colorInterpolationFilters="sRGB">
    <feTurbulence type="fractalNoise" baseFrequency={field.frequency} numOctaves={field.octaves} seed={7} result="noise">
      <animate attributeName="baseFrequency" values={field.drift} dur={DRIFT_DURATION} repeatCount="indefinite" />
    </feTurbulence>
    <feDisplacementMap in="SourceGraphic" in2="noise" scale={field.scale} xChannelSelector="R" yChannelSelector="G" />
  </filter>;
}

// The energy of a transfer (2026-12-11, direct feedback: "not a ball running across", chevrons with energy glows that
// distort, more strongly as it turns into the check). While sending, a long soft light rides under the arrows in a haze;
// on landing it gathers at the lane's centre and lets go as a warped bloom and a wave, under the check.
export function TransferEnergy({ isPending, isSuccess }: { isPending: boolean; isSuccess: boolean }) {
  const id = useId();
  return <svg className={styles.energy} data-pending={isPending ? '' : undefined} data-success={isSuccess ? '' : undefined} aria-hidden="true">
    <defs>
      <Warp id={`${id}haze`} field={HAZE} />
      <Warp id={`${id}surge`} field={SURGE} />
      <radialGradient id={`${id}flow`}>
        <stop offset="0" className={styles.flowCore} />
        <stop offset="1" className={styles.clear} />
      </radialGradient>
      <radialGradient id={`${id}bloom`}>
        <stop offset="0" className={styles.bloomCore} />
        <stop offset=".45" className={styles.bloomMid} />
        <stop offset="1" className={styles.clear} />
      </radialGradient>
      <radialGradient id={`${id}wave`}>
        <stop offset=".55" className={styles.clear} />
        <stop offset=".8" className={styles.waveCrest} />
        <stop offset="1" className={styles.clear} />
      </radialGradient>
    </defs>
    <g filter={`url(#${id}haze)`}>
      <ellipse className={styles.flow} cx="50%" cy="50%" rx="45%" ry="22%" fill={`url(#${id}flow)`} />
    </g>
    {isSuccess && <g filter={`url(#${id}surge)`}>
      <circle className={styles.bloom} cx="50%" cy="50%" r="50%" fill={`url(#${id}bloom)`} />
      <circle className={styles.wave} cx="50%" cy="50%" r="50%" fill={`url(#${id}wave)`} />
    </g>}
  </svg>;
}
