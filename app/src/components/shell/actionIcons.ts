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

/** The tone each action's circle takes (ActionsFlow.module.css, data-tone), the activity initials' tints (2026-11-09, direct
 *  feedback): money coming in or buying is green, going out or selling is the alert's, moving between is the info's. */
export const ACTION_TONES: Record<ActionIcon, 'info' | 'up' | 'alert' | 'signal'> = {
  send: 'alert', transfer: 'info', add: 'up', bill: 'signal', receive: 'up', buy: 'up', sell: 'alert', trade: 'info',
};
