export interface UltimoCanje {
  readonly nombreCliente: string;
  readonly recompensa: string;
  readonly fecha: Date;
}

/** Cifras que ve el dueño. Lo "del periodo" se cuenta entre `desde` (incluido) y `hasta` (excluido). */
export interface DatosResumen {
  readonly clientesTotales: number;
  readonly clientesNuevos: number;
  readonly sellosSumados: number;
  readonly visitas: number;
  readonly canjes: number;
  readonly canjesTotales: number;
  readonly premiosPendientes: number;
  /** Los 10 canjes más recientes de todos los tiempos, del más nuevo al más antiguo. */
  readonly ultimosCanjes: readonly UltimoCanje[];
}

/**
 * Puerto de LECTURA para el panel del dueño. Lee de la base de datos (no de la memoria
 * del proceso), así las cifras sobreviven a los reinicios de Render.
 */
export interface ConsultaResumen {
  resumen(desde: Date, hasta: Date): Promise<DatosResumen>;
}
