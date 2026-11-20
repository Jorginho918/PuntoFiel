import type { Cliente } from "../../dominio/Cliente";
import type { Tarjeta } from "../../dominio/Tarjeta";

/** Lo que recibe el cliente al inscribirse: qué tarjeta digital le tocó y dónde obtenerla. */
export interface EmisionTarjetaDigital {
  readonly tipo: string;
  readonly enlace: string;
}

/**
 * Producto del Factory Method: la tarjeta que el cliente lleva en su celular
 * (Google Wallet, PWA, Apple...). Todas se emiten y se actualizan igual.
 */
export abstract class TarjetaDigital {
  abstract readonly tipo: string;

  abstract emitir(tarjeta: Tarjeta, cliente: Cliente): Promise<EmisionTarjetaDigital>;

  /** Refleja en el celular el estado actual de la tarjeta. */
  abstract actualizar(tarjeta: Tarjeta): Promise<void>;
}
