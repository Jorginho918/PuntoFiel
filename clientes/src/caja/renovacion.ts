const MARGEN_MS = 8_000;
const MINIMO_MS = 1_000;

/** Cuánto esperar para pedir el siguiente QR: un poco antes de que venza el actual. */
export function milisegundosParaRenovar(venceEn: Date, ahora: Date, margenMs = MARGEN_MS): number {
  return Math.max(MINIMO_MS, venceEn.getTime() - ahora.getTime() - margenMs);
}

/** Segundos que le quedan al QR (para la cuenta regresiva). Nunca negativo. */
export function segundosRestantes(venceEn: Date, ahora: Date): number {
  return Math.max(0, Math.ceil((venceEn.getTime() - ahora.getTime()) / 1000));
}
