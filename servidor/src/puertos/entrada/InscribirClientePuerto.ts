import type { EmisionTarjetaDigital } from "../salida/TarjetaDigital";
import type { CasoDeUso } from "./CasoDeUso";

export interface InscribirClienteEntrada {
  readonly nombre: string;
  readonly telefono: string;
  readonly autorizaDatos: boolean;
  /** Opcional, "AAAA-MM-DD". */
  readonly fechaNacimiento?: string;
  /** User-Agent del navegador del cliente; decide qué tarjeta digital recibe. */
  readonly dispositivo?: string;
}

export interface InscribirClienteSalida {
  readonly clienteId: string;
  readonly tarjetaId: string;
  readonly token: string;
  readonly tarjetaDigital: EmisionTarjetaDigital;
}

export type InscribirClientePuerto = CasoDeUso<InscribirClienteEntrada, InscribirClienteSalida>;
