import {
  ArrowDownLeftIcon, ArrowPathIcon, ArrowsRightLeftIcon, ArrowTrendingDownIcon, ArrowTrendingUpIcon, ArrowUpRightIcon,
  DocumentTextIcon, PlusIcon,
} from '@heroicons/react/24/outline';
import type { ActionIcon } from '../../engine/actions';

/** Each action's picture (engine/actions.ts names them; the engine stays free of components). */
export const ACTION_ICONS: Record<ActionIcon, typeof PlusIcon> = {
  send: ArrowUpRightIcon, transfer: ArrowsRightLeftIcon, add: PlusIcon, bill: DocumentTextIcon, receive: ArrowDownLeftIcon,
  buy: ArrowTrendingUpIcon, sell: ArrowTrendingDownIcon, trade: ArrowPathIcon,
};
