import { ReglaSellos } from "../../src/dominio/ReglaSellos";

/** Regla de prueba que suma una cantidad fija (simula doble sello, etc.). */
export class ReglaFija extends ReglaSellos {
  constructor(private readonly n: number) {
    super();
  }

  cantidad(): number {
    return this.n;
  }
}
