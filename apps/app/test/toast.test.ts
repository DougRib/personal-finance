import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { dismissToast, getToasts, showToast, subscribeToasts } from '../src/lib/toast';

const messages = () => getToasts().map((t) => t.message);

beforeEach(() => vi.useFakeTimers());
afterEach(() => {
  getToasts().forEach((t) => dismissToast(t.id));
  vi.useRealTimers();
});

describe('avisos de canto', () => {
  it('avisa quem está ouvindo e some sozinho', () => {
    const listener = vi.fn();
    const stop = subscribeToasts(listener);
    showToast('success', 'Conta salva');
    expect(messages()).toEqual(['Conta salva']);
    expect(listener).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(3500);
    expect(messages()).toEqual([]);
    expect(listener).toHaveBeenCalledTimes(2);
    stop();
  });

  it('erro fica mais tempo que sucesso', () => {
    showToast('error', 'Sem conexão');
    vi.advanceTimersByTime(3500);
    expect(messages()).toEqual(['Sem conexão']);
    vi.advanceTimersByTime(2500);
    expect(messages()).toEqual([]);
  });

  it('o mesmo aviso não empilha e reinicia o tempo', () => {
    showToast('success', 'Conta salva');
    vi.advanceTimersByTime(3000);
    showToast('success', 'Conta salva');
    expect(messages()).toEqual(['Conta salva']);
    vi.advanceTimersByTime(3000);
    expect(messages()).toEqual(['Conta salva']);
  });

  it('mostra no máximo três, descartando o mais antigo', () => {
    ['um', 'dois', 'três', 'quatro'].forEach((m) => showToast('success', m));
    expect(messages()).toEqual(['dois', 'três', 'quatro']);
  });

  it('pode ser dispensado antes da hora', () => {
    showToast('error', 'Falhou');
    dismissToast(getToasts()[0]!.id);
    expect(messages()).toEqual([]);
  });
});
