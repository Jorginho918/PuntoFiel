import type { Canje } from "../../dominio/Canje";
import type { RepositorioCanjes } from "../../puertos/salida/RepositorioCanjes";

export class MemoriaRepositorioCanjes implements RepositorioCanjes {
  private readonly canjes: Canje[] = [];

  async guardar(canje: Canje): Promise<void> {
    this.canjes.push(canje);
  }

  /** Solo para pruebas: el puerto no necesita leer canjes todavía. */
  todos(): readonly Canje[] {
    return this.canjes;
  }
}
