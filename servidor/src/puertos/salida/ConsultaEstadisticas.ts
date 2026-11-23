/** Un tramo de tiempo: `desde` se incluye y `hasta` no. */
export interface PeriodoPedido {
  readonly desde: Date;
  readonly hasta: Date;
}

/** Lo que pasó dentro de un periodo. */
export interface CifrasPeriodo {
  readonly sellos: number;
  readonly visitas: number;
  readonly canjes: number;
  readonly clientesNuevos: number;
}

/**
 * Puerto de LECTURA para las estadísticas del dueño. Recibe los tramos ya calculados (quién decide
 * dónde empieza un día es la aplicación, no la base de datos) y devuelve un resultado por tramo,
 * en el mismo orden.
 */
export interface ConsultaEstadisticas {
  porPeriodo(periodos: readonly PeriodoPedido[]): Promise<readonly CifrasPeriodo[]>;
}
