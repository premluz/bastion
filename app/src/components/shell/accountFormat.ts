import type { AccountCurrency, AccountPurpose, MoneyAccount } from '../../engine/ledger/accounts';

/** Each account currency's sign, written before the amount. */
export const CURRENCY_SIGNS: Record<AccountCurrency, string> = { USD: '$', EUR: '€' };

/** An amount in an account's own currency, from its cents: "€100.00", "$1,850.00". */
export const formatAccountAmount = (cents: number, currency: AccountCurrency) =>
  `${CURRENCY_SIGNS[currency]}${(cents / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

/** What kind of money an account holds, for the line under its name. */
export const accountKind = (account: MoneyAccount) => (account.assetId ? 'Stablecoin' : 'Cash');

/** What each purpose is called on screen. */
export const PURPOSE_NAMES: Record<AccountPurpose, string> = { spending: 'Spending', saving: 'Saving' };
