import type { Account, Bill, Card, Category, InvoiceDetail, Occurrence, Overview, Transaction } from '@mywallet/contracts';
import { todayISO, type Month } from '@mywallet/domain';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from './api';
import { showToast } from './toast';

export const useAccounts = () => useQuery({ queryKey: ['accounts'], queryFn: () => api<Account[]>('/accounts') });

export const useCategories = () =>
  useQuery({ queryKey: ['categories'], queryFn: () => api<Category[]>('/categories') });

export const useBills = () => useQuery({ queryKey: ['bills'], queryFn: () => api<Bill[]>('/bills') });

export const useOccurrences = (month: Month, enabled = true) =>
  useQuery({
    enabled,
    queryKey: ['occurrences', month],
    queryFn: () => api<Occurrence[]>(`/occurrences?month=${month}&today=${todayISO()}`),
  });

export const useCards = () => useQuery({ queryKey: ['cards'], queryFn: () => api<Card[]>(`/cards?today=${todayISO()}`) });

export const useInvoice = (cardId: string, month: Month) =>
  useQuery({
    queryKey: ['invoice', cardId, month],
    queryFn: () => api<InvoiceDetail>(`/cards/${cardId}/invoices/${month}?today=${todayISO()}`),
  });

export const useOverview = () =>
  useQuery({ queryKey: ['overview'], queryFn: () => api<Overview>(`/overview?today=${todayISO()}`) });

export function useTransactions(filter: { month: Month; q?: string; accountId?: string }) {
  const params = Object.entries(filter)
    .filter(([, value]) => value)
    .map(([key, value]) => `${key}=${encodeURIComponent(value!)}`)
    .join('&');
  return useQuery({ queryKey: ['transactions', params], queryFn: () => api<Transaction[]>(`/transactions?${params}`) });
}

/**
 * Gravação: avisa no canto se deu certo (`done`) ou errado, e as telas buscam os dados de novo.
 * Sem `done`, o sucesso é silencioso.
 */
export function useAction<Input = void, Output = void>(action: (input: Input) => Promise<Output>, done?: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: action,
    onSuccess: () => {
      if (done) showToast('success', done);
      return client.invalidateQueries();
    },
    onError: (error) => showToast('error', error.message),
  });
}
