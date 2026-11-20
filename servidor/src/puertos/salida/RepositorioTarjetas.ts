import type { Tarjeta } from "../../dominio/Tarjeta";

export interface RepositorioTarjetas {
  /**
   * Guarda la tarjeta. Si la instancia vino de este repositorio y otro proceso
   * la modificó entretanto, lanza ConflictoDeConcurrenciaError (bloqueo optimista).
   * Una instancia que no vino del repositorio se guarda como alta o sobrescribe.
   */
  guardar(tarjeta: Tarjeta): Promise<void>;
  buscarPorId(id: string): Promise<Tarjeta | null>;
  buscarPorToken(token: string): Promise<Tarjeta | null>;
}
