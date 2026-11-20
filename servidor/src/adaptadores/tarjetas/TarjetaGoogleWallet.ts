import type { Cliente } from "../../dominio/Cliente";
import type { Tarjeta } from "../../dominio/Tarjeta";
import { type EmisionTarjetaDigital, TarjetaDigital } from "../../puertos/salida/TarjetaDigital";
import type { GoogleWalletAdapter } from "./GoogleWalletAdapter";

/** Tarjeta en Google Wallet (Android). Delega en el adaptador todo lo de Google. */
export class TarjetaGoogleWallet extends TarjetaDigital {
  readonly tipo = "google_wallet";

  constructor(private readonly adapter: GoogleWalletAdapter) {
    super();
  }

  async emitir(tarjeta: Tarjeta, cliente: Cliente): Promise<EmisionTarjetaDigital> {
    return { tipo: this.tipo, enlace: await this.adapter.emitir(tarjeta, cliente) };
  }

  actualizar(tarjeta: Tarjeta): Promise<void> {
    return this.adapter.actualizar(tarjeta);
  }
}
