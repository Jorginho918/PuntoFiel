import { Recompensa } from "./Recompensa";

export class DescuentoPorcentaje extends Recompensa {
  constructor(private readonly porcentaje: number) {
    super();
  }

  descripcion(): string {
    return `${this.porcentaje}% de descuento`;
  }
}
