import type { CifrasPeriodo } from "../salida/ConsultaEstadisticas";
import type { CasoDeUso } from "./CasoDeUso";

export interface DiaEstadistica extends CifrasPeriodo {
  /** Día en hora de Colombia (AAAA-MM-DD). */
  readonly fecha: string;
}

export interface EstadisticasPanelSalida {
  /** Los últimos días, del más antiguo al de hoy. */
  readonly dias: readonly DiaEstadistica[];
  /** La suma de todos los días de la lista. */
  readonly totales: CifrasPeriodo;
}

export type ConsultarEstadisticasPanelPuerto = CasoDeUso<void, EstadisticasPanelSalida>;
