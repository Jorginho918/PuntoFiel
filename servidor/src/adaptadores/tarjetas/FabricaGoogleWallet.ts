import { FabricaTarjetaDigital } from "../../puertos/salida/FabricaTarjetaDigital";
import type { TarjetaDigital } from "../../puertos/salida/TarjetaDigital";
import type { GoogleWalletAdapter } from "./GoogleWalletAdapter";
import { TarjetaGoogleWallet } from "./TarjetaGoogleWallet";

/** Google Wallet solo existe en Android. */
export class FabricaGoogleWallet extends FabricaTarjetaDigital {
  constructor(private readonly adapter: GoogleWalletAdapter) {
    super();
  }

  atiende(dispositivo: string): boolean {
    return /android/i.test(dispositivo);
  }

  crearTarjetaDigital(): TarjetaDigital {
    return new TarjetaGoogleWallet(this.adapter);
  }
}
