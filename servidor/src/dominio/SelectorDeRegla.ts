import type { ContextoSello } from "./ContextoSello";
import type { ReglaSellos } from "./ReglaSellos";

/**
 * Elige la regla vigente sin preguntar "de qué tipo es": cada regla dice si
 * aplica, y entre las que aplican gana la que da más sellos (en empate, la
 * primera). Agregar una promoción es agregar una clase, no tocar esta.
 */
export class SelectorDeRegla {
  constructor(
    private readonly porDefecto: ReglaSellos,
    private readonly especiales: readonly ReglaSellos[],
  ) {}

  elegir(contexto: ContextoSello): ReglaSellos {
    const candidatas = [this.porDefecto, ...this.especiales.filter((r) => r.aplicaA(contexto))];
    return candidatas.reduce((mejor, r) => (r.cantidad() > mejor.cantidad() ? r : mejor));
  }
}
