import { useId, useLayoutEffect, useRef, useState } from 'react';
import styles from './FlowLight.module.css';

/** The chevron's own drawing (heroicons' outline ChevronRightIcon), so the mask's stroke lies exactly on the icon's. */
const CHEVRON = { d: 'm8.25 4.5 7.5 7.5-7.5 7.5', box: 24, stroke: 1.5 } as const;
/** SVG timing attributes cannot read CSS tokens: one pass of the band every 2.4 s, across in the first 85% of it, at a
 *  steady speed so it lights the chevrons as fully as the rings (after Premlab's v2; eased, it rushed the middle). */
const PASS = { duration: '2.4s', keyTimes: '0;0.85;1' } as const;
/** The band's width, in px. */
const BAND = 96;
/** The bloom's two blurs, in px (SVG filter attributes cannot read CSS either), and the room the filter keeps round the
 *  route for them: a near glow round the lit stroke and a far halo, the halo laid twice. */
const BLOOM = { near: 3, far: 10, room: 48 } as const;

interface Ring { x: number; y: number; r: number; width: number }
interface Chevron { x: number; y: number; scale: number }
interface Layout { width: number; height: number; rings: Ring[]; chevrons: Chevron[] }

/** An element's box within `route`, in the route's own px: client rects, undone of any uniform scale the screen is under
 *  (a pane stage opening), so the mask lies on the strokes in the route's coordinates. */
function boxWithin(element: Element, route: HTMLElement) {
  const outer = route.getBoundingClientRect();
  const inner = element.getBoundingClientRect();
  const scale = route.offsetWidth / Math.max(1, outer.width);
  return { x: (inner.left - outer.left) * scale, y: (inner.top - outer.top) * scale, width: inner.width * scale, height: inner.height * scale };
}

function measure(route: HTMLElement): Layout {
  const rings = Array.from(route.querySelectorAll('[data-flow-stroke="ring"]'), (disc) => {
    const box = boxWithin(disc, route);
    // The ring stands just outside the disc (PaymentCard.module.css, --slide-route-ring-width), centred on its edge.
    const width = Number.parseFloat(getComputedStyle(disc).getPropertyValue('--slide-route-ring-width'));
    if (!Number.isFinite(width)) throw new Error('FlowLight: --slide-route-ring-width is not a length (theme/slide-submit.css).');
    return { x: box.x + box.width / 2, y: box.y + box.height / 2, r: box.width / 2 + width / 2, width };
  });
  const chevrons = Array.from(route.querySelectorAll('[data-flow-stroke="chevron"]'), (icon) => {
    const box = boxWithin(icon, route);
    return { x: box.x, y: box.y, scale: box.width / CHEVRON.box };
  });
  return { width: route.offsetWidth, height: route.offsetHeight, rings, chevrons };
}

// The money moving, after Premlab's slide-to-submit-v2 (2026-12-13, direct feedback: "no gradient glow passing through,
// exactly like v2: the avatars' borders and chevrons are a mask"): while the transfer runs, one band of light slides
// through the route from the source to the destination, seen only inside its own strokes (the two rings and the three
// chevrons, an SVG mask of the same shapes): nothing is drawn outside the UI. Where it passes, the lit part of a stroke
// blooms outward, as v2's does (2026-12-13, direct request): the masked band is blurred and laid under itself, so the
// halo exists only round what the band is lighting, never as a shape of its own. Measures the route it sits in.
export function FlowLight() {
  const id = useId();
  const svg = useRef<SVGSVGElement>(null);
  const [layout, setLayout] = useState<Layout | null>(null);
  useLayoutEffect(() => {
    const route = svg.current?.parentElement;
    if (!route) return undefined;
    const update = () => setLayout(measure(route));
    update();
    const sizes = new ResizeObserver(update);
    sizes.observe(route);
    return () => sizes.disconnect();
  }, []);
  return <svg ref={svg} className={styles.light} aria-hidden="true">
    {layout && <>
      <defs>
        <linearGradient id={`${id}band`}>
          <stop offset="0" className={styles.edge} />
          <stop offset=".3" className={styles.body} />
          <stop offset=".5" className={styles.core} />
          <stop offset=".7" className={styles.body} />
          <stop offset="1" className={styles.edge} />
        </linearGradient>
        <filter id={`${id}bloom`} filterUnits="userSpaceOnUse" x={-BLOOM.room} y={-BLOOM.room}
          width={layout.width + BLOOM.room * 2} height={layout.height + BLOOM.room * 2}>
          <feGaussianBlur in="SourceGraphic" stdDeviation={BLOOM.near} result="near" />
          <feGaussianBlur in="SourceGraphic" stdDeviation={BLOOM.far} result="far" />
          <feMerge>
            <feMergeNode in="far" />
            <feMergeNode in="far" />
            <feMergeNode in="near" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
        <mask id={`${id}mask`} maskUnits="userSpaceOnUse" x="0" y="0" width={layout.width} height={layout.height}>
          {layout.rings.map((ring) => <circle key={ring.x} cx={ring.x} cy={ring.y} r={ring.r} strokeWidth={ring.width} className={styles.shape} />)}
          {layout.chevrons.map((chevron) => <path key={chevron.x} d={CHEVRON.d} strokeWidth={CHEVRON.stroke}
            transform={`translate(${chevron.x} ${chevron.y}) scale(${chevron.scale})`} className={styles.shape} />)}
        </mask>
      </defs>
      <g filter={`url(#${id}bloom)`}>
        <g mask={`url(#${id}mask)`}>
          <rect x={-BAND} y="0" width={BAND} height={layout.height} fill={`url(#${id}band)`}>
            <animate attributeName="x" values={`${-BAND};${layout.width};${layout.width}`} keyTimes={PASS.keyTimes} dur={PASS.duration}
              calcMode="linear" repeatCount="indefinite" />
          </rect>
        </g>
      </g>
    </>}
  </svg>;
}
