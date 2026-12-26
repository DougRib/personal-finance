import { describe, expect, it } from 'vitest';
import { addDays, countAlerts, dueAlert, limitAlert } from '../src';

const today = '2026-12-30';
const open = (dueOn: string) => dueAlert({ paid: false, dueOn }, today);

describe('alerta de vencimento', () => {
  it('atrasada quando o vencimento já passou', () => {
    expect(open('2026-12-29')).toBe('late');
  });

  it('vence em breve de hoje até três dias, mesmo virando o ano', () => {
    expect(open('2026-12-30')).toBe('soon');
    expect(open('2027-01-02')).toBe('soon');
  });

  it('sem alerta a partir do quarto dia', () => {
    expect(open('2027-01-03')).toBe('ok');
  });

  it('paga não alerta, mesmo vencida', () => {
    expect(dueAlert({ paid: true, dueOn: '2026-12-01' }, today)).toBe('paid');
  });
});

describe('alerta de limite do cartão', () => {
  it('avisa a partir de 80% e estoura a partir de 100%', () => {
    expect(limitAlert(79_999, 100_000)).toBe('ok');
    expect(limitAlert(80_000, 100_000)).toBe('near');
    expect(limitAlert(99_999, 100_000)).toBe('near');
    expect(limitAlert(100_000, 100_000)).toBe('over');
  });

  it('sem limite cadastrado, qualquer uso estoura', () => {
    expect(limitAlert(0, 0)).toBe('ok');
    expect(limitAlert(1, 0)).toBe('over');
  });
});

describe('contagem para os selos', () => {
  it('soma dias virando o mês e o ano', () => {
    expect(addDays('2026-12-30', 3)).toBe('2027-01-02');
    expect(addDays('2027-02-27', 2)).toBe('2027-03-01');
  });

  it('separa atrasadas das que vencem em breve e ignora o resto', () => {
    expect(countAlerts(['2026-12-01', '2026-12-29', '2026-12-30', '2027-01-02', '2027-01-20'], today)).toEqual({ late: 2, soon: 2 });
    expect(countAlerts([], today)).toEqual({ late: 0, soon: 0 });
  });
});
