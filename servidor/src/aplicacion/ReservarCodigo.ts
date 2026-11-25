import type { ReservarCodigoEntrada, ReservarCodigoPuerto } from "../puertos/entrada/ReservarCodigoPuerto";
import type { ComprobanteDeReserva, ReservadorCodigo } from "../puertos/salida/ReservadorCodigo";

export interface DependenciasReservarCodigo {
  readonly reservador: ReservadorCodigo;
}

/** Aparta el sello de un cliente nuevo mientras crea su tarjeta. El controlador solo llama a esto. */
export class ReservarCodigo implements ReservarCodigoPuerto {
  constructor(private readonly d: DependenciasReservarCodigo) {}

  ejecutar(entrada: ReservarCodigoEntrada): Promise<ComprobanteDeReserva> {
    return this.d.reservador.reservar(entrada.codigo);
  }
}
