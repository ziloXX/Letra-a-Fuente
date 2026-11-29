/**
 * Códigos de error tipados que viajan entre módulos, workers y la interfaz.
 * La interfaz los traduce con `t.errors[code]`, nunca muestra mensajes internos.
 */

export const APP_ERROR_CODES = [
  'photo_open',
  'photo_iphone',
  'scan_failed',
  'cache_miss',
  'worker_crashed',
  'font_build',
  'zip_build',
  'storage_quota',
  'storage_unavailable',
  'storage_failed',
] as const;

export type AppErrorCode = (typeof APP_ERROR_CODES)[number];

export class AppError extends Error {
  readonly code: AppErrorCode;

  constructor(code: AppErrorCode, cause?: unknown) {
    super(code);
    this.name = 'AppError';
    this.code = code;
    if (cause !== undefined) {
      (this as { cause?: unknown }).cause = cause;
    }
  }
}

export function isAppErrorCode(value: unknown): value is AppErrorCode {
  return typeof value === 'string' && (APP_ERROR_CODES as readonly string[]).includes(value);
}

/** Devuelve el código de un error conocido o el código de reserva indicado. */
export function errorCodeOf(err: unknown, fallback: AppErrorCode): AppErrorCode {
  if (err instanceof AppError) return err.code;
  if (err && typeof err === 'object' && isAppErrorCode((err as { code?: unknown }).code)) {
    return (err as { code: AppErrorCode }).code;
  }
  return fallback;
}
