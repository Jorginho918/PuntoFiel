const MARGEN_MS = 8_000;
const MINIMO_MS = 1_000;
/** Vigencia que se asume cuando el reloj de la tablet no coincide con el del servidor. */
const VIGENCIA_SUPUESTA_MS = 30_000;
/** Un código nunca dura tanto: más que esto significa que los relojes no coinciden. */
const VIGENCIA_MAXIMA_CREIBLE_MS = 5 * 60_000;

/** Cuánto esperar para pedir el siguiente QR: un poco antes de que venza el actual. */
export function milisegundosParaRenovar(venceEn: Date, ahora: Date, margenMs = MARGEN_MS): number {
  return Math.max(MINIMO_MS, venceEn.getTime() - ahora.getTime() - margenMs);
}

/** Segundos que le quedan al QR (para la cuenta regresiva). Nunca negativo. */
export function segundosRestantes(venceEn: Date, ahora: Date): number {
  return Math.max(0, Math.ceil((venceEn.getTime() - ahora.getTime()) / 1000));
}

/**
 * El vencimiento llega con la hora del SERVIDOR. Si el reloj de la tablet está muy
 * adelantado o atrasado, el código parecería vencido (o eterno) y se pediría uno
 * nuevo cada segundo. En ese caso se asumen 30 s desde ahora y se avisa del desfase.
 */
export function vencimientoLocal(venceEn: Date, ahora: Date): { vence: Date; desfase: boolean } {
  const vida = venceEn.getTime() - ahora.getTime();
  const creible = vida > 0 && vida <= VIGENCIA_MAXIMA_CREIBLE_MS;
  return creible
    ? { vence: venceEn, desfase: false }
    : { vence: new Date(ahora.getTime() + VIGENCIA_SUPUESTA_MS), desfase: true };
}
