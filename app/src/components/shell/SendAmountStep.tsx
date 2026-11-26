import { Button } from '@astryxdesign/core/Button';
import { Icon } from '@astryxdesign/core/Icon';
import { IconButton } from '@astryxdesign/core/IconButton';
import { ArrowsUpDownIcon } from '@heroicons/react/24/outline';
import type { AssetDetail } from '../../engine/assetDetail';
import type { SendRecipient } from '../../engine/sendRecipient';
import { recipientName } from '../../engine/sendRecipient';
import { AmountDisplay } from './AmountDisplay';
import { AmountKeypad } from './AmountKeypad';
import { formatQuantity, formatUsd } from './assetFormat';
import { FlowStep } from './FlowLayer';
import { SEND_PRESETS, useSendAmount } from './useSendAmount';
import moneyStyles from './MoneyFlows.module.css';
import styles from './SendAmountStep.module.css';

type Props = {
  asset: AssetDetail;
  recipient: SendRecipient;
  /** Coming back from the review: the token quantity typed before. */
  initialQuantity?: number;
  onReview: (quantity: number) => void;
  onBack: () => void;
};

// The "how much" step (2026-11-19, direct feedback): the recipient is already chosen, so only the keypad takes input; a
// breach is red on the amount itself, and the button says what is missing rather than just greying out.
export function SendAmountStep({ asset, recipient, initialQuantity, onReview, onBack }: Props) {
  const held = asset.position?.quantity ?? 0;
  const amount = useSendAmount({ price: asset.price, held, ...(initialQuantity === undefined ? {} : { initialQuantity }) });
  const isUsd = amount.unit === 'usd';
  const caption = amount.isOver ? `More than your ${formatQuantity(held, asset.symbol)}`
    : isUsd ? `≈ ${formatQuantity(amount.quantity, asset.symbol)}` : `≈ ${formatUsd(amount.quantity * asset.price)}`;
  const isEmpty = amount.quantity <= 0;
  const label = isEmpty ? 'Enter amount' : amount.isOver ? `Not enough ${asset.symbol}` : 'Review';
  return <FlowStep header={{ title: `Send ${asset.symbol}`, leading: 'back', onLeadingClick: onBack }}
    footer={<>
      <div className={moneyStyles.presets}>
        {SEND_PRESETS.map(({ label: preset, fraction }) => <Button key={preset} label={preset} variant="secondary" size="sm"
          className={moneyStyles.preset} isDisabled={held <= 0} onClick={() => amount.applyPreset(fraction)} />)}
      </div>
      <AmountKeypad onKey={amount.press} />
      <Button label={label} variant="primary" className={moneyStyles.primary} isDisabled={isEmpty || amount.isOver}
        onClick={() => onReview(amount.quantity)} />
    </>}>
    <div className={styles.recipient}>
      <Button label={`To ${recipientName(recipient)}`} variant="secondary" size="sm" className={moneyStyles.preset} onClick={onBack} />
    </div>
    <AmountDisplay amount={amount.text} caption={caption} isOver={amount.isOver}
      {...(isUsd ? { prefix: '$' } : { suffix: asset.symbol })} />
    <div className={styles.swap}>
      <IconButton label={isUsd ? `Enter amount in ${asset.symbol}` : 'Enter amount in USD'} variant="secondary" className={styles.swapButton}
        icon={<Icon icon={ArrowsUpDownIcon} size="sm" />} onClick={amount.swap} />
    </div>
  </FlowStep>;
}
