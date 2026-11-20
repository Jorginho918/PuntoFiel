import type { FabricaTarjetaDigital } from "../puertos/salida/FabricaTarjetaDigital";
import type { TarjetaDigital } from "../puertos/salida/TarjetaDigital";

/**
 * Elige la fábrica sin `if (android) ... else if (iphone)`: cada fábrica dice
 * si atiende el dispositivo. Agregar un tipo de tarjeta es agregar una fábrica.
 */
export class SelectorDeFabrica {
  constructor(
    private readonly fabricas: readonly FabricaTarjetaDigital[],
    private readonly porDefecto: FabricaTarjetaDigital,
  ) {}

  fabricaPara(dispositivo: string): FabricaTarjetaDigital {
    return this.fabricas.find((f) => f.atiende(dispositivo)) ?? this.porDefecto;
  }

  /** Para actualizar una tarjeta ya emitida: la encuentra por el tipo que se guardó. */
  tarjetaDeTipo(tipo: string): TarjetaDigital | null {
    return (
      [...this.fabricas, this.porDefecto]
        .map((f) => f.crearTarjetaDigital())
        .find((t) => t.tipo === tipo) ?? null
    );
  }
}
