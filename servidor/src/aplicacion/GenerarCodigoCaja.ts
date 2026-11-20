import type { GenerarCodigoCajaPuerto } from "../puertos/entrada/GenerarCodigoCajaPuerto";
import type { CodigoDeCaja, GeneradorCodigoCaja } from "../puertos/salida/GeneradorCodigoCaja";

export interface DependenciasGenerarCodigoCaja {
  readonly generador: GeneradorCodigoCaja;
}

/** Pide un código nuevo para el QR de la caja. El controlador solo llama a esto. */
export class GenerarCodigoCaja implements GenerarCodigoCajaPuerto {
  constructor(private readonly d: DependenciasGenerarCodigoCaja) {}

  ejecutar(): Promise<CodigoDeCaja> {
    return this.d.generador.generar();
  }
}
