import { useEffect, useState } from 'react';
import { useAccounts } from './queries';
import { storage } from './storage';

const KEY = 'mw_last_account';

/** Banco escolhido num formulário; começa no último usado. */
export function useAccountChoice() {
  const accounts = useAccounts().data ?? [];
  const [chosen, setChosen] = useState<string | null>(null);

  useEffect(() => {
    void storage.get(KEY).then((id) => setChosen((current) => current ?? id));
  }, []);

  const accountId = accounts.some((a) => a.id === chosen) ? chosen! : (accounts[0]?.id ?? '');
  return {
    accountId,
    options: accounts.map((a) => ({ value: a.id, label: a.name })),
    select: setChosen,
    remember: () => void storage.set(KEY, accountId),
  };
}
