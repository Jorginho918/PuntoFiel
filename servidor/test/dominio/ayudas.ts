import { ReglaSellos } from "../../src/dominio/ReglaSellos";
import type { ContextoSello } from "../../src/dominio/ContextoSello";
import { aMomentoLocal } from "../../src/dominio/MomentoLocal";

/** Regla de prueba que suma una cantidad fija y aplica según se le indique. */
export class ReglaFija extends ReglaSellos {
  constructor(
    private readonly n: number,
    private readonly aplica: boolean = true,
  ) {
    super();
  }

  cantidad(): number {
    return this.n;
  }

  aplicaA(_contexto: ContextoSello): boolean {
    return this.aplica;
  }
}

/** Contexto de prueba a partir de una hora UTC. */
export function contexto(utc: string, esCumpleanos = false): ContextoSello {
  return { momento: aMomentoLocal(new Date(utc)), esCumpleanos };
}
