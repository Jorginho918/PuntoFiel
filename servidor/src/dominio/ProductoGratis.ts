import { Recompensa } from "./Recompensa";

export class ProductoGratis extends Recompensa {
  constructor(private readonly producto: string) {
    super();
  }

  descripcion(): string {
    return `${this.producto} gratis`;
  }
}
