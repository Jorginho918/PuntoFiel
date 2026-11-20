import { Tarjeta } from "../../dominio/Tarjeta";
import type { RepositorioTarjetas } from "../../puertos/salida/RepositorioTarjetas";

/** Guarda y devuelve copias, como lo haría una base real. */
export class MemoriaRepositorioTarjetas implements RepositorioTarjetas {
  private readonly tarjetas = new Map<string, Tarjeta>();

  async guardar(tarjeta: Tarjeta): Promise<void> {
    this.tarjetas.set(tarjeta.id, copiar(tarjeta));
  }

  async buscarPorId(id: string): Promise<Tarjeta | null> {
    const guardada = this.tarjetas.get(id);
    return guardada === undefined ? null : copiar(guardada);
  }
}

function copiar(t: Tarjeta): Tarjeta {
  return new Tarjeta(t.id, t.clienteId, t.token, t.sellos, t.estado);
}
