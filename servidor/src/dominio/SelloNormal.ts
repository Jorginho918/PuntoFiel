import type { ContextoSello } from "./ContextoSello";
import { ReglaSellos } from "./ReglaSellos";

export class SelloNormal extends ReglaSellos {
  cantidad(): number {
    return 1;
  }

  aplicaA(_contexto: ContextoSello): boolean {
    return true;
  }
}
