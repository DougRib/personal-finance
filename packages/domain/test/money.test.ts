import { describe, expect, it } from 'vitest';
import { formatBRL, parseBalance, parseBRL } from '../src';

describe('parseBRL', () => {
  it.each([
    ['1.234,56', 123456],
    ['99,90', 9990],
    ['99.90', 9990],
    ['R$ 1.500', 150000],
    ['7', 700],
    ['0,1', 10],
    ['1234567,89', 123456789],
  ])('lê %s', (text, cents) => expect(parseBRL(text)).toBe(cents));

  it.each(['', 'abc', '-5', '0', '1,234', '1.23,4', '12,3,4', '99999999999999'])(
    'recusa %s',
    (text) => expect(parseBRL(text)).toBeNull(),
  );
});

describe('parseBalance', () => {
  it('aceita saldo zero e negativo', () => {
    expect(parseBalance('0')).toBe(0);
    expect(parseBalance('-150,25')).toBe(-15025);
  });
  it('recusa texto', () => expect(parseBalance('x')).toBeNull());
});

describe('formatBRL', () => {
  it.each([
    [0, 'R$\u00a00,00'],
    [5, 'R$\u00a00,05'],
    [123456789, 'R$\u00a01.234.567,89'],
    [-100, '-R$\u00a01,00'],
  ])('formata %i', (cents, text) => expect(formatBRL(cents)).toBe(text));
});
