import type { Cliente } from "../../dominio/Cliente";
import type { Tarjeta } from "../../dominio/Tarjeta";
import { type EmisionTarjetaDigital, TarjetaDigital } from "../../puertos/salida/TarjetaDigital";

/** Tarjeta web instalable. Funciona en cualquier navegador, incluido iPhone. */
export class TarjetaPWA extends TarjetaDigital {
  readonly tipo = "pwa";

  constructor(private readonly urlBase: string) {
    super();
  }

  async emitir(tarjeta: Tarjeta, _cliente: Cliente): Promise<EmisionTarjetaDigital> {
    return { tipo: this.tipo, enlace: `${this.urlBase}/tarjeta?t=${encodeURIComponent(tarjeta.token)}` };
  }

  /** La PWA siempre lee su estado de la API, así que no hay nada que empujar. */
  async actualizar(_tarjeta: Tarjeta): Promise<void> {}
}
