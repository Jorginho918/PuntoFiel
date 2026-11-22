import { ConflictoDeConcurrenciaError } from "../../dominio/errores";
import { Tarjeta } from "../../dominio/Tarjeta";
import type { RepositorioTarjetas } from "../../puertos/salida/RepositorioTarjetas";

interface Guardada {
  readonly tarjeta: Tarjeta;
  readonly version: number;
}

/**
 * Guarda y devuelve copias, como lo haría una base real, y detecta
 * modificaciones simultáneas con un número de versión por tarjeta.
 */
export class MemoriaRepositorioTarjetas implements RepositorioTarjetas {
  private readonly guardadas = new Map<string, Guardada>();
  /** Versión con la que cada instancia entregada fue leída o guardada. */
  private readonly versionesVistas = new WeakMap<Tarjeta, number>();

  async guardar(tarjeta: Tarjeta): Promise<void> {
    const actual = this.guardadas.get(tarjeta.id);
    const vista = this.versionesVistas.get(tarjeta);

    // Instancia que no vino del repositorio: alta (o sobrescritura al sembrar datos).
    const version = vista === undefined ? 0 : this.siguienteVersion(actual, vista);

    this.guardadas.set(tarjeta.id, { tarjeta: copiar(tarjeta), version });
    this.versionesVistas.set(tarjeta, version);
  }

  async buscarPorId(id: string): Promise<Tarjeta | null> {
    return this.entregar(this.guardadas.get(id));
  }

  async buscarPorToken(token: string): Promise<Tarjeta | null> {
    const encontrada = [...this.guardadas.values()].find((g) => g.tarjeta.token === token);
    return this.entregar(encontrada);
  }

  /** Solo para el resumen en memoria: copias de todas las tarjetas guardadas. */
  todas(): readonly Tarjeta[] {
    return [...this.guardadas.values()].map((g) => copiar(g.tarjeta));
  }

  private siguienteVersion(actual: Guardada | undefined, vista: number): number {
    if (actual === undefined || actual.version !== vista) throw new ConflictoDeConcurrenciaError();
    return vista + 1;
  }

  private entregar(guardada: Guardada | undefined): Tarjeta | null {
    if (guardada === undefined) return null;
    const copia = copiar(guardada.tarjeta);
    this.versionesVistas.set(copia, guardada.version);
    return copia;
  }
}

function copiar(t: Tarjeta): Tarjeta {
  return new Tarjeta(t.id, t.clienteId, t.token, t.sellos, t.estado);
}
