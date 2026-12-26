import { addMonths, monthOf, todayISO, type Month } from '@mywallet/domain';
import { invalid } from '../../shared/errors';

/** Sem limite, um mês como 9999-12 criaria dezenas de milhares de linhas. */
export function checkHorizon(month: Month) {
  if (month > addMonths(monthOf(todayISO()), 36) || month < '2000-01') {
    throw invalid('Mês fora do intervalo permitido.');
  }
}
