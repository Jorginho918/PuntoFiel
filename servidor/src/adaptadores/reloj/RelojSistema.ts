import type { Reloj } from "../../puertos/salida/Reloj";

/** El reloj real. En las pruebas se usa RelojFijo. */
export class RelojSistema implements Reloj {
  ahora(): Date {
    return new Date();
  }
}
