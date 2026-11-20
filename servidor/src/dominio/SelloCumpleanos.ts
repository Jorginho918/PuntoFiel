import type { ContextoSello } from "./ContextoSello";
import { ReglaSellos } from "./ReglaSellos";

/** Suma 3 sellos el día del cumpleaños del cliente (valor provisional). */
export class SelloCumpleanos extends ReglaSellos {
  cantidad(): number {
    return 3;
  }

  aplicaA(contexto: ContextoSello): boolean {
    return contexto.esCumpleanos;
  }
}
