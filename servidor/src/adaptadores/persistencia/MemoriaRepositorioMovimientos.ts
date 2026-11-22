import type { MovimientoSello } from "../../dominio/MovimientoSello";
import type { RepositorioMovimientos } from "../../puertos/salida/RepositorioMovimientos";

export class MemoriaRepositorioMovimientos implements RepositorioMovimientos {
  private readonly movimientos: MovimientoSello[] = [];

  async guardar(movimiento: MovimientoSello): Promise<void> {
    this.movimientos.push(movimiento);
  }

  async listarPorTarjeta(tarjetaId: string): Promise<MovimientoSello[]> {
    return this.movimientos.filter((m) => m.tarjetaId === tarjetaId);
  }

  /** Solo para el resumen en memoria. */
  todos(): readonly MovimientoSello[] {
    return this.movimientos;
  }
}
