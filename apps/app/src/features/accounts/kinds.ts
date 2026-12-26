import type { AccountKind } from '@mywallet/contracts';

export const ACCOUNT_KINDS: { value: AccountKind; label: string }[] = [
  { value: 'checking', label: 'Conta corrente' },
  { value: 'savings', label: 'Poupança ou caixinha' },
  { value: 'cash', label: 'Dinheiro' },
];

export const kindLabel = (kind: AccountKind) => ACCOUNT_KINDS.find((k) => k.value === kind)!.label;
