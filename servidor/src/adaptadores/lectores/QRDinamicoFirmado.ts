import { createHmac, timingSafeEqual } from "node:crypto";
import { CodigoInvalidoError } from "../../dominio/errores";
import type { CodigoDeCaja, GeneradorCodigoCaja } from "../../puertos/salida/GeneradorCodigoCaja";
import type { GeneradorIdentificadores } from "../../puertos/salida/GeneradorIdentificadores";
import type { LectorCodigo, LecturaCodigo } from "../../puertos/salida/LectorCodigo";
import type { Reloj } from "../../puertos/salida/Reloj";
import type { RepositorioCodigosUsados } from "../../puertos/salida/RepositorioCodigosUsados";

const VERSION = "v1";
const LARGO_MINIMO_SECRETO = 32;

export interface ConfigQRDinamico {
  readonly secreto: string;
  readonly reloj: Reloj;
  readonly usados: RepositorioCodigosUsados;
  readonly generador: GeneradorIdentificadores;
  readonly vigenciaSegundos?: number;
}

/**
 * Código de la caja: `v1.<número único>.<vencimiento en ms>.<firma HMAC-SHA256>`.
 * Genera los códigos (GeneradorCodigoCaja) y los lee (LectorCodigo).
 */
export class QRDinamicoFirmado implements GeneradorCodigoCaja, LectorCodigo {
  private readonly vigenciaMs: number;

  constructor(private readonly c: ConfigQRDinamico) {
    if (c.secreto.length < LARGO_MINIMO_SECRETO) {
      throw new Error(`El secreto del QR debe tener al menos ${LARGO_MINIMO_SECRETO} caracteres`);
    }
    this.vigenciaMs = (c.vigenciaSegundos ?? 30) * 1000;
  }

  async generar(): Promise<CodigoDeCaja> {
    const numero = this.c.generador.nuevoId();
    const venceEn = new Date(this.c.reloj.ahora().getTime() + this.vigenciaMs);
    const vence = String(venceEn.getTime());
    return { codigo: [VERSION, numero, vence, this.firmar(numero, vence)].join("."), venceEn };
  }

  async verificar(codigo: string): Promise<LecturaCodigo> {
    const [version, numero, vence, firma, ...sobrante] = codigo.split(".");
    const incompleto = [version, numero, vence, firma].some((p) => p === undefined || p === "");

    if (version !== VERSION || incompleto || sobrante.length > 0 || !/^\d+$/.test(vence as string)) {
      throw new CodigoInvalidoError();
    }
    if (!this.firmaCoincide(numero as string, vence as string, firma as string)) {
      throw new CodigoInvalidoError();
    }

    const venceEn = new Date(Number(vence));
    if (this.c.reloj.ahora().getTime() >= venceEn.getTime()) throw new CodigoInvalidoError();

    return { origen: "qr_dinamico", identificador: numero as string, venceEn };
  }

  async consumir(lectura: LecturaCodigo): Promise<void> {
    const primeraVez = await this.c.usados.marcarUsado(lectura.identificador, lectura.venceEn);
    if (!primeraVez) throw new CodigoInvalidoError();
  }

  private firmar(numero: string, vence: string): string {
    return createHmac("sha256", this.c.secreto).update(`${numero}.${vence}`).digest("base64url");
  }

  private firmaCoincide(numero: string, vence: string, recibida: string): boolean {
    const esperada = Buffer.from(this.firmar(numero, vence));
    const dada = Buffer.from(recibida);
    return esperada.length === dada.length && timingSafeEqual(esperada, dada);
  }
}
