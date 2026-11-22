import type { Cliente } from "../../dominio/Cliente";
import type { RepositorioClientes } from "../../puertos/salida/RepositorioClientes";

/** Cliente es inmutable, así que se puede compartir sin copiar. */
export class MemoriaRepositorioClientes implements RepositorioClientes {
  private readonly clientes = new Map<string, Cliente>();

  async guardar(cliente: Cliente): Promise<void> {
    this.clientes.set(cliente.id, cliente);
  }

  async buscarPorId(id: string): Promise<Cliente | null> {
    return this.clientes.get(id) ?? null;
  }

  /** Solo para el resumen en memoria: el puerto de clientes no lista. */
  todos(): readonly Cliente[] {
    return [...this.clientes.values()];
  }
}
