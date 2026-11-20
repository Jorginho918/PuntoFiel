import type { ContextoSello } from "./ContextoSello";
import { ReglaSellos } from "./ReglaSellos";

/** Suma 2 sellos el día de la semana configurado (0 = domingo ... 6 = sábado). */
export class DobleSello extends ReglaSellos {
  constructor(private readonly diaSemana: number) {
    super();
  }

  cantidad(): number {
    return 2;
  }

  aplicaA(contexto: ContextoSello): boolean {
    return contexto.momento.diaSemana === this.diaSemana;
  }
}
