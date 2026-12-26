/** Fila dos avisos de canto. Quem desenha é `ui/Toaster`; qualquer código pode avisar. */
export type ToastKind = 'success' | 'error';

export interface Toast {
  id: number;
  kind: ToastKind;
  message: string;
}

const DURATION: Record<ToastKind, number> = { success: 3500, error: 6000 };
const MAX = 3;

let toasts: Toast[] = [];
let nextId = 1;
const timers = new Map<number, ReturnType<typeof setTimeout>>();
const listeners = new Set<() => void>();

export const getToasts = () => toasts;

export function subscribeToasts(listener: () => void) {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

function publish(next: Toast[]) {
  for (const toast of toasts) {
    if (!next.includes(toast)) clearTimeout(timers.get(toast.id));
  }
  toasts = next;
  listeners.forEach((listener) => listener());
}

export const dismissToast = (id: number) => publish(toasts.filter((t) => t.id !== id));

export function showToast(kind: ToastKind, message: string) {
  // O mesmo aviso de novo não empilha: só ganha mais tempo.
  const repeated = toasts.find((t) => t.kind === kind && t.message === message);
  const toast = repeated ?? { id: nextId++, kind, message };
  clearTimeout(timers.get(toast.id));
  timers.set(toast.id, setTimeout(() => dismissToast(toast.id), DURATION[kind]));
  if (!repeated) publish([...toasts, toast].slice(-MAX));
}
