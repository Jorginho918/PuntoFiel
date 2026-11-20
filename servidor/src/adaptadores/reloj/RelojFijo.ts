import type { Reloj } from "../../puertos/salida/Reloj";

/** Reloj controlable para probar horarios, vencimientos e intervalos. */
export class RelojFijo implements Reloj {
  constructor(private actual: Date) {}

  ahora(): Date {
    return this.actual;
  }

  avanzarMinutos(minutos: number): void {
    this.actual = new Date(this.actual.getTime() + minutos * 60_000);
  }
}
