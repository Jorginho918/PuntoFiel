import type { RepositorioTarjetasDigitales } from "../../puertos/salida/RepositorioTarjetasDigitales";

export class MemoriaRepositorioTarjetasDigitales implements RepositorioTarjetasDigitales {
  private readonly tipos = new Map<string, string>();

  async guardar(tarjetaId: string, tipo: string): Promise<void> {
    this.tipos.set(tarjetaId, tipo);
  }

  async buscarTipo(tarjetaId: string): Promise<string | null> {
    return this.tipos.get(tarjetaId) ?? null;
  }
}
