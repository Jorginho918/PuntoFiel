import type { UltimoCanje } from "../salida/ConsultaResumen";
import type { CasoDeUso } from "./CasoDeUso";

export interface ResumenPanelSalida {
  /** Día al que corresponde "hoy", en hora de Colombia (AAAA-MM-DD). */
  readonly fecha: string;
  readonly clientes: { readonly totales: number; readonly nuevosHoy: number };
  readonly hoy: { readonly sellos: number; readonly visitas: number; readonly canjes: number };
  readonly canjesTotales: number;
  readonly premiosPendientes: number;
  readonly ultimosCanjes: readonly UltimoCanje[];
}

export type ConsultarResumenPanelPuerto = CasoDeUso<void, ResumenPanelSalida>;
