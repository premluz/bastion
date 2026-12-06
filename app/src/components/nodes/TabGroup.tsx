import { Children, useState, type ReactNode } from 'react';
import { Tab, TabList } from '@astryxdesign/core/TabList';
import { Text } from '@astryxdesign/core/Text';
import type { TabGroupProps } from '../../contracts/props/tab-group';
import styles from './TabGroup.module.css';

// TabList, not SegmentedControl: each tab is a different view of the answer, not a value of one view.
export function TabGroup({ label, tabs, children }: TabGroupProps & { children?: ReactNode }) {
  const [selected, setSelected] = useState(tabs[0] ?? '');
  const views = Children.toArray(children);
  // The renderer has no error boundary, so a mismatch is shown in place rather than thrown, which would blank the answer.
  if (views.length !== tabs.length) {
    return <Text type="supporting" color="secondary" role="alert">{`tab-group "${label}": ${tabs.length} tabs but ${views.length} child views.`}</Text>;
  }
  return (
    <section className={styles.group} aria-label={label}>
      <TabList aria-label={label} value={selected} onChange={setSelected} layout="fill" size="lg" hasDivider>
        {tabs.map((tab) => <Tab key={tab} value={tab} label={tab} />)}
      </TabList>
      <div className={styles.view}>{views[tabs.indexOf(selected)]}</div>
    </section>
  );
}
