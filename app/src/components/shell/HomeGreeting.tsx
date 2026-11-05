import { Text } from '@astryxdesign/core/Text';
import { greetingFor, USER_FIRST_NAME } from './greeting';
import styles from './HomeGreeting.module.css';

// The calm home's greeting (2026-10-31, direct feedback: smaller, and in the header at the avatar's level; the date line
// removed 2026-11-05): the header's own start side, beside the avatar, so it stays put while the page scrolls under it.
export function HomeGreeting() {
  const now = new Date();
  return (
    <div className={styles.root}>
      <Text as="h1" className={styles.hello}>{greetingFor(now.getHours())}, {USER_FIRST_NAME}</Text>
    </div>
  );
}
