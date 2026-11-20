import { CodigoInvalidoError } from "../../src/dominio/errores";
import type { EventoDeDominio } from "../../src/dominio/eventos";
import type { GeneradorIdentificadores } from "../../src/puertos/salida/GeneradorIdentificadores";
import type { LectorCodigo, LecturaCodigo } from "../../src/puertos/salida/LectorCodigo";
import type { PublicadorEventos } from "../../src/puertos/salida/PublicadorEventos";
import type { RegistroErrores } from "../../src/puertos/salida/RegistroErrores";

/** Ids predecibles: id-1, id-2... y token-1, token-2... */
export class GeneradorSecuencial implements GeneradorIdentificadores {
  private ids = 0;
  private tokens = 0;

  nuevoId(): string {
    return `id-${++this.ids}`;
  }

  nuevoToken(): string {
    return `token-${++this.tokens}`;
  }
}

/** Publicador que solo anota lo publicado, para verificar en las pruebas. */
export class PublicadorEspia implements PublicadorEventos {
  readonly publicados: EventoDeDominio[] = [];

  async publicar(evento: EventoDeDominio): Promise<void> {
    this.publicados.push(evento);
  }
}

/** Registro que solo anota los errores, para verificar que se reportaron. */
export class RegistroErroresEspia implements RegistroErrores {
  readonly errores: { origen: string; error: unknown }[] = [];

  registrar(origen: string, error: unknown): void {
    this.errores.push({ origen, error });
  }
}

/** Lector que acepta solo los códigos indicados y los gasta una sola vez. */
export class LectorFalso implements LectorCodigo {
  private readonly usados = new Set<string>();

  constructor(private readonly validos: readonly string[] = ["QR-OK"]) {}

  async verificar(codigo: string): Promise<LecturaCodigo> {
    if (!this.validos.includes(codigo)) throw new CodigoInvalidoError();
    return { origen: "qr_dinamico", identificador: codigo, venceEn: new Date("2099-01-01T00:00:00Z") };
  }

  async consumir(lectura: LecturaCodigo): Promise<void> {
    if (this.usados.has(lectura.identificador)) throw new CodigoInvalidoError();
    this.usados.add(lectura.identificador);
  }

  fueConsumido(codigo: string): boolean {
    return this.usados.has(codigo);
  }
}
