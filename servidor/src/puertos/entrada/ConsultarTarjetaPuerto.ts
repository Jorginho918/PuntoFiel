import type { CasoDeUso } from "./CasoDeUso";

export interface ConsultarTarjetaEntrada {
  /** Token secreto de la tarjeta: es lo único que el cliente conoce. */
  readonly token: string;
}

export interface MovimientoConsultado {
  readonly cantidad: number;
  readonly fecha: Date;
  readonly origen: string;
}

export interface ConsultarTarjetaSalida {
  readonly tarjetaId: string;
  readonly clienteId: string;
  readonly nombreCliente: string;
  /** Descripción del premio al completar la tarjeta (ej. "Café gratis"). */
  readonly recompensa: string;
  readonly sellos: number;
  readonly estado: string;
  readonly sellosParaPremio: number;
  readonly historial: readonly MovimientoConsultado[];
}

export type ConsultarTarjetaPuerto = CasoDeUso<ConsultarTarjetaEntrada, ConsultarTarjetaSalida>;
