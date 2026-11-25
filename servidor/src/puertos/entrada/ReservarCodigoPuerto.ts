import type { ComprobanteDeReserva } from "../salida/ReservadorCodigo";
import type { CasoDeUso } from "./CasoDeUso";

export interface ReservarCodigoEntrada {
  /** El código que el cliente escaneó del QR de la caja. */
  readonly codigo: string;
}

export type ReservarCodigoPuerto = CasoDeUso<ReservarCodigoEntrada, ComprobanteDeReserva>;
