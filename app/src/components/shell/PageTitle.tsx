import { Heading } from '@astryxdesign/core/Heading';
import styles from './PageTitle.module.css';

// A destination's name at the top of its page (2026-11-16, direct request with a light-mode mock: Money, Investments,
// Explore). The tabs dock carries no labels, so the page says where you are.
export function PageTitle({ title }: { title: string }) {
  return <Heading level={1} type="display-2" className={styles.root}>{title}</Heading>;
}
