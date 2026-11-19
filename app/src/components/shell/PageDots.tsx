import styles from './PageDots.module.css';

export interface PageDotsProps {
  count: number;
  activeIndex: number;
}

// A carousel's page marks, drawn and nothing more (2026-11-15, direct request with a mock: "they shouldn't do anything for
// now"). PromoCarousel's dots are buttons wired to its scroll track; these have no track to follow and no tap, so they are
// hidden from assistive tech rather than offered as controls that do nothing.
export function PageDots({ count, activeIndex }: PageDotsProps) {
  return <div className={styles.root} aria-hidden="true">
    {Array.from({ length: count }, (_, index) => <span key={index} className={styles.dot} data-active={index === activeIndex} />)}
  </div>;
}
