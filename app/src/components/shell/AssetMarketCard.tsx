import { useLayoutEffect, useRef, useState } from 'react';
import { Button } from '@astryxdesign/core/Button';
import { Text } from '@astryxdesign/core/Text';
import { SectionHeading } from '../nodes/SectionHeading';
import styles from './AssetDetailCards.module.css';

// The asset's market (2026-11-06, direct request with a reference): its figures as label–value rows on the cards' glass,
// then what it is, held to a few lines until asked for more.
export function AssetMarketCard({ stats, about }: { stats: { label: string; value: string }[]; about?: string | undefined }) {
  const [isExpanded, setIsExpanded] = useState(false);
  // "More" only when the clamp actually hides something.
  const aboutRef = useRef<HTMLDivElement>(null);
  const [isClipped, setIsClipped] = useState(false);
  useLayoutEffect(() => {
    const text = aboutRef.current?.firstElementChild;
    setIsClipped(text instanceof HTMLElement && text.scrollHeight > text.clientHeight);
  }, [about]);
  return <>
    {stats.length > 0 && <section aria-label="Market">
      <SectionHeading title="Market" />
      <dl className={`${styles.card} ${styles.rows}`}>
        {stats.map((stat) => (
          <div key={stat.label} className={styles.row}>
            <dt><Text type="body" color="secondary">{stat.label}</Text></dt>
            <dd><Text type="body" hasTabularNumbers>{stat.value}</Text></dd>
          </div>
        ))}
      </dl>
    </section>}
    {about && <section aria-label="About">
      <SectionHeading title="About" />
      <div ref={aboutRef}><Text type="body" color="secondary" className={styles.about} data-expanded={isExpanded}>{about}</Text></div>
      {isClipped && !isExpanded && <Button label="More" variant="ghost" size="sm" className={styles.more} onClick={() => setIsExpanded(true)} />}
    </section>}
  </>;
}
