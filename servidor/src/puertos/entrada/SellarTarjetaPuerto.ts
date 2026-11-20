import type { CasoDeUso } from "./CasoDeUso";

export interface SellarTarjetaEntrada {
  /** Token secreto de la tarjeta. */
  readonly token: string;
  /** Código escaneado (QR dinámico de la caja). */
  readonly codigo: string;
}

export interface SellarTarjetaSalida {
  readonly tarjetaId: string;
  readonly cantidadSumada: number;
  readonly sellos: number;
  readonly estado: string;
}

export type SellarTarjetaPuerto = CasoDeUso<SellarTarjetaEntrada, SellarTarjetaSalida>;
