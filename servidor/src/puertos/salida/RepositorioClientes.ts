import type { Cliente } from "../../dominio/Cliente";

export interface RepositorioClientes {
  guardar(cliente: Cliente): Promise<void>;
  buscarPorId(id: string): Promise<Cliente | null>;
}
