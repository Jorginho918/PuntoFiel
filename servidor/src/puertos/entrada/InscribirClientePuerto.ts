import type { CasoDeUso } from "./CasoDeUso";

export interface InscribirClienteEntrada {
  readonly nombre: string;
  readonly telefono: string;
  readonly autorizaDatos: boolean;
  /** Opcional, "AAAA-MM-DD". */
  readonly fechaNacimiento?: string;
}

export interface InscribirClienteSalida {
  readonly clienteId: string;
  readonly tarjetaId: string;
  readonly token: string;
}

export type InscribirClientePuerto = CasoDeUso<InscribirClienteEntrada, InscribirClienteSalida>;
