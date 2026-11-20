import type { Reloj } from "../../puertos/salida/Reloj";
import type { RepositorioCodigosUsados } from "../../puertos/salida/RepositorioCodigosUsados";

export class MemoriaRepositorioCodigosUsados implements RepositorioCodigosUsados {
  private readonly usados = new Map<string, Date>();

  constructor(private readonly reloj: Reloj) {}

  async marcarUsado(identificador: string, venceEn: Date): Promise<boolean> {
    this.olvidarVencidos();
    if (this.usados.has(identificador)) return false;
    this.usados.set(identificador, venceEn);
    return true;
  }

  /** Un código vencido ya no pasa `verificar()`, así que no hace falta recordarlo. */
  private olvidarVencidos(): void {
    const ahora = this.reloj.ahora().getTime();
    for (const [id, venceEn] of this.usados) {
      if (venceEn.getTime() < ahora) this.usados.delete(id);
    }
  }
}
