import type { ReactNode } from 'react';
import { Collapsible } from '@astryxdesign/core/Collapsible';
import { Text } from '@astryxdesign/core/Text';
import type { AccordionSectionProps } from '../../contracts/props/accordion-section';
import { TrendDelta } from './TrendDelta';
import styles from './AccordionSection.module.css';

export function AccordionSection({ title, value, changePercent, defaultOpen, children }: AccordionSectionProps & { children?: ReactNode }) {
  return (
    <Collapsible className={styles.section} defaultIsOpen={defaultOpen}
      trigger={
        <div className={styles.summary}>
          <Text type="body" weight="medium">{title}</Text>
          <div className={styles.figures}>
            <Text type="body" hasTabularNumbers>{value}</Text>
            {changePercent !== undefined && <TrendDelta value={changePercent} />}
          </div>
        </div>
      }>
      <div className={styles.body}>{children}</div>
    </Collapsible>
  );
}
