import type { TarjetaDigital } from "./TarjetaDigital";

/**
 * Creator del Factory Method. Cada subclase decide qué dispositivos atiende y
 * qué TarjetaDigital concreta crea; quien la usa solo conoce esta clase.
 */
export abstract class FabricaTarjetaDigital {
  /** @param dispositivo el User-Agent del navegador del cliente */
  abstract atiende(dispositivo: string): boolean;

  /** El factory method. */
  abstract crearTarjetaDigital(): TarjetaDigital;
}
