import type { Cliente } from "../../dominio/Cliente";
import type { Tarjeta } from "../../dominio/Tarjeta";
import { type EmisionTarjetaDigital, TarjetaDigital } from "../../puertos/salida/TarjetaDigital";

/**
 * EJEMPLO para demostrar OCP: Apple Wallet real exige cuenta de desarrollador
 * paga, así que el enlace apunta a un .pkpass que todavía no se genera.
 */
export class TarjetaAppleWallet extends TarjetaDigital {
  readonly tipo = "apple_wallet";

  constructor(private readonly urlBase: string) {
    super();
  }

  async emitir(tarjeta: Tarjeta, _cliente: Cliente): Promise<EmisionTarjetaDigital> {
    return { tipo: this.tipo, enlace: `${this.urlBase}/pases/${encodeURIComponent(tarjeta.token)}.pkpass` };
  }

  /** En el ejemplo no hay servicio de push de Apple; no se actualiza nada. */
  async actualizar(_tarjeta: Tarjeta): Promise<void> {}
}
