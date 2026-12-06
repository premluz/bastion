import { Text } from '@astryxdesign/core/Text';
import type { TooltipContentProps } from 'recharts';
import tooltipStyles from './chartTooltip.module.css';

const VALUE_FORMAT = new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 });

// The charts' shared tooltip (moved out of chartCraft.tsx, over the file budget). A figure reads as it does on the axis:
// grouped, two decimals at most, with the series' own unit (recharts passes a series' `unit` through the payload).
export function TokenTooltip({ active, payload, label }: TooltipContentProps) {
  if (!active || !payload || payload.length === 0) return null;
  return (
    <div className={tooltipStyles.tooltip}>
      <Text type="supporting" color="primary" weight="semibold">
        {label}
      </Text>
      {payload.map((entry) => (
        <div key={entry.dataKey as string} className={tooltipStyles.row}>
          <Text type="supporting" color="secondary">{entry.name}</Text>
          <Text type="supporting" color="primary" hasTabularNumbers>
            {typeof entry.value === 'number' ? VALUE_FORMAT.format(entry.value) : entry.value}{entry.unit}
          </Text>
        </div>
      ))}
    </div>
  );
}
