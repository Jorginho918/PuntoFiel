/** Colombia no usa horario de verano: el desfase es fijo (UTC-5). */
const DESFASE_NEGOCIO_MINUTOS = -5 * 60;

/** Fecha y hora vistas en la zona del negocio (el servidor corre en UTC). */
export interface MomentoLocal {
  readonly anio: number;
  /** 1 a 12 */
  readonly mes: number;
  readonly dia: number;
  /** 0 = domingo ... 6 = sábado */
  readonly diaSemana: number;
  readonly hora: number;
  readonly minuto: number;
}

export function aMomentoLocal(fecha: Date): MomentoLocal {
  const d = new Date(fecha.getTime() + DESFASE_NEGOCIO_MINUTOS * 60_000);
  return {
    anio: d.getUTCFullYear(),
    mes: d.getUTCMonth() + 1,
    dia: d.getUTCDate(),
    diaSemana: d.getUTCDay(),
    hora: d.getUTCHours(),
    minuto: d.getUTCMinutes(),
  };
}

export function mismoDia(a: MomentoLocal, b: MomentoLocal): boolean {
  return a.anio === b.anio && a.mes === b.mes && a.dia === b.dia;
}
