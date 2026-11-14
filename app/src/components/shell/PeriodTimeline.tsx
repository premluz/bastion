import styles from './PeriodTimeline.module.css';

export interface TimelineOption {
  id: string;
}

interface PeriodTimelineProps<T extends TimelineOption> {
  options: readonly T[];
  activeId: string;
  onSelect: (option: T) => void;
}

// The chart's timeframe switcher: every option shown in a row beneath the chart, not behind a dropdown (2026-11-09 on the
// asset page, 2026-11-10 on Investments). 'LIVE' carries a dot.
export function PeriodTimeline<T extends TimelineOption>({ options, activeId, onSelect }: PeriodTimelineProps<T>) {
  return (
    <div className={styles.timeline} role="tablist" aria-label="Chart timeframe">
      {options.map((option) => (
        <button key={option.id} type="button" role="tab" aria-selected={option.id === activeId}
          className={styles.timelineItem} onClick={() => onSelect(option)}>
          {option.id === 'LIVE' && <span className={styles.liveDot} aria-hidden="true" />}
          {option.id}
        </button>
      ))}
    </div>
  );
}
