import { FabricaTarjetaDigital } from "../../puertos/salida/FabricaTarjetaDigital";
import type { TarjetaDigital } from "../../puertos/salida/TarjetaDigital";
import { TarjetaPWA } from "./TarjetaPWA";

/** Fábrica por defecto: la PWA sirve para cualquier dispositivo. */
export class FabricaPWA extends FabricaTarjetaDigital {
  constructor(private readonly urlBase: string) {
    super();
  }

  atiende(_dispositivo: string): boolean {
    return true;
  }

  crearTarjetaDigital(): TarjetaDigital {
    return new TarjetaPWA(this.urlBase);
  }
}
