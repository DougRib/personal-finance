import { describe, expect, it } from 'vitest';
import { addMonths, dueDateIn, formatDateBR, monthOf, monthsBetween, parseDateBR, todayISO } from '../src';

describe('calendário', () => {
  it('vence no último dia quando o mês é curto', () => {
    expect(dueDateIn('2027-02', 31)).toBe('2027-02-28');
    expect(dueDateIn('2028-02', 31)).toBe('2028-02-29');
    expect(dueDateIn('2027-04', 31)).toBe('2027-04-30');
    expect(dueDateIn('2027-01', 5)).toBe('2027-01-05');
  });
  it('soma meses atravessando o ano', () => {
    expect(addMonths('2026-12', 1)).toBe('2027-01');
    expect(addMonths('2027-01', -1)).toBe('2026-12');
    expect(addMonths('2026-05', 24)).toBe('2028-05');
  });
  it('lista os meses de um intervalo, inclusive', () => {
    expect(monthsBetween('2026-11', '2027-02')).toEqual(['2026-11', '2026-12', '2027-01', '2027-02']);
    expect(monthsBetween('2027-02', '2027-01')).toEqual([]);
  });
  it('converte datas brasileiras', () => {
    expect(parseDateBR('26/12/2026')).toBe('2026-12-26');
    expect(parseDateBR('31/02/2027')).toBeNull();
    expect(parseDateBR('2027-01-01')).toBeNull();
    expect(formatDateBR('2026-12-05')).toBe('05/12/2026');
    expect(monthOf('2026-12-05')).toBe('2026-12');
  });
  it('usa o dia local, não o UTC', () => {
    expect(todayISO(new Date(2026, 11, 31, 23, 30))).toBe('2026-12-31');
  });
});
