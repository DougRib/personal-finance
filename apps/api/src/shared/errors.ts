/** Erro com mensagem segura para mostrar a quem usa o app. */
export class AppError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
  ) {
    super(message);
  }
}

export const notFound = () => new AppError(404, 'not_found', 'Registro não encontrado.');
export const conflict = (message: string) => new AppError(409, 'conflict', message);
export const invalid = (message: string) => new AppError(400, 'invalid', message);

/** Devolve o primeiro registro ou responde 404. */
export function required<T>(rows: T[]): T {
  const [row] = rows;
  if (!row) throw notFound();
  return row;
}

export const isUniqueViolation = (error: unknown): boolean => {
  const code = (e: unknown) => (e as { code?: string } | undefined)?.code;
  return code(error) === '23505' || code((error as { cause?: unknown })?.cause) === '23505';
};
