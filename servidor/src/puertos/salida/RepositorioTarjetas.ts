import type { Tarjeta } from "../../dominio/Tarjeta";

export interface RepositorioTarjetas {
  guardar(tarjeta: Tarjeta): Promise<void>;
  buscarPorId(id: string): Promise<Tarjeta | null>;
}
