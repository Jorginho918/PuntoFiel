import { FabricaTarjetaDigital } from "../../puertos/salida/FabricaTarjetaDigital";
import type { TarjetaDigital } from "../../puertos/salida/TarjetaDigital";
import { TarjetaAppleWallet } from "./TarjetaAppleWallet";

/** EJEMPLO: no se registra en main.ts; sirve para mostrar que agregar un tipo no toca nada existente. */
export class FabricaAppleWallet extends FabricaTarjetaDigital {
  constructor(private readonly urlBase: string) {
    super();
  }

  atiende(dispositivo: string): boolean {
    return /iphone|ipad/i.test(dispositivo);
  }

  crearTarjetaDigital(): TarjetaDigital {
    return new TarjetaAppleWallet(this.urlBase);
  }
}
