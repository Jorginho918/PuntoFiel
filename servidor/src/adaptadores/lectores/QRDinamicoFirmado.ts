import { createHmac, timingSafeEqual } from "node:crypto";
import { CodigoInvalidoError } from "../../dominio/errores";
import type { CodigoDeCaja, GeneradorCodigoCaja } from "../../puertos/salida/GeneradorCodigoCaja";
import type { GeneradorIdentificadores } from "../../puertos/salida/GeneradorIdentificadores";
import type { LectorCodigo, LecturaCodigo } from "../../puertos/salida/LectorCodigo";
import type { Reloj } from "../../puertos/salida/Reloj";
import type { ComprobanteDeReserva, ReservadorCodigo } from "../../puertos/salida/ReservadorCodigo";
import type { RepositorioCodigosUsados } from "../../puertos/salida/RepositorioCodigosUsados";

/** Código que se dibuja en la tablet de la caja. */
const VERSION_CODIGO = "v1";
/** Comprobante que recibe un cliente nuevo al apartar su sello. */
const VERSION_COMPROBANTE = "r1";
const VERSIONES_QUE_SE_PUEDEN_LEER: ReadonlySet<string> = new Set([VERSION_CODIGO, VERSION_COMPROBANTE]);
const LARGO_MINIMO_SECRETO = 32;
const VIGENCIA_CODIGO_SEGUNDOS = 30;
const VIGENCIA_RESERVA_SEGUNDOS = 20 * 60;

export interface ConfigQRDinamico {
  readonly secreto: string;
  readonly reloj: Reloj;
  readonly usados: RepositorioCodigosUsados;
  readonly generador: GeneradorIdentificadores;
  readonly vigenciaSegundos?: number;
  /** Cuánto dura el comprobante de un cliente nuevo (por defecto 20 minutos). */
  readonly vigenciaReservaSegundos?: number;
}

/**
 * Códigos firmados: `<versión>.<número único>.<vencimiento en ms>.<firma HMAC-SHA256>`.
 * - `v1`: el código del QR de la caja (30 s). Lo genera (GeneradorCodigoCaja) y lo lee (LectorCodigo).
 * - `r1`: el comprobante de un cliente nuevo (20 min). Lo entrega `reservar` (ReservadorCodigo) y se lee igual.
 * La versión entra en la firma: un `v1` no se puede hacer pasar por `r1`, ni al revés.
 */
export class QRDinamicoFirmado implements GeneradorCodigoCaja, LectorCodigo, ReservadorCodigo {
  private readonly vigenciaMs: number;
  private readonly vigenciaReservaMs: number;

  constructor(private readonly c: ConfigQRDinamico) {
    if (c.secreto.length < LARGO_MINIMO_SECRETO) {
      throw new Error(`El secreto del QR debe tener al menos ${LARGO_MINIMO_SECRETO} caracteres`);
    }
    this.vigenciaMs = (c.vigenciaSegundos ?? VIGENCIA_CODIGO_SEGUNDOS) * 1000;
    this.vigenciaReservaMs = (c.vigenciaReservaSegundos ?? VIGENCIA_RESERVA_SEGUNDOS) * 1000;
  }

  async generar(): Promise<CodigoDeCaja> {
    const { texto, venceEn } = this.emitir(VERSION_CODIGO, this.vigenciaMs);
    return { codigo: texto, venceEn };
  }

  async reservar(codigo: string): Promise<ComprobanteDeReserva> {
    // Solo se aparta un código de la caja: un comprobante no se puede volver a reservar (alargaría la reserva sin fin).
    const lectura = this.leer(codigo, VERSION_CODIGO);
    await this.consumir(lectura);
    const { texto, venceEn } = this.emitir(VERSION_COMPROBANTE, this.vigenciaReservaMs);
    return { comprobante: texto, venceEn };
  }

  async verificar(codigo: string): Promise<LecturaCodigo> {
    const version = codigo.split(".")[0] ?? "";
    if (!VERSIONES_QUE_SE_PUEDEN_LEER.has(version)) throw new CodigoInvalidoError();
    return this.leer(codigo, version);
  }

  async consumir(lectura: LecturaCodigo): Promise<void> {
    const primeraVez = await this.c.usados.marcarUsado(lectura.identificador, lectura.venceEn);
    if (!primeraVez) throw new CodigoInvalidoError();
  }

  private emitir(version: string, vigenciaMs: number): { texto: string; venceEn: Date } {
    const numero = this.c.generador.nuevoId();
    const venceEn = new Date(this.c.reloj.ahora().getTime() + vigenciaMs);
    const vence = String(venceEn.getTime());
    return { texto: [version, numero, vence, this.firmar(version, numero, vence)].join("."), venceEn };
  }

  /** Revisa forma, versión, firma y vencimiento sin gastar el código. */
  private leer(codigo: string, versionEsperada: string): LecturaCodigo {
    const [version, numero, vence, firma, ...sobrante] = codigo.split(".");
    const incompleto = [version, numero, vence, firma].some((p) => p === undefined || p === "");

    if (version !== versionEsperada || incompleto || sobrante.length > 0 || !/^\d+$/.test(vence as string)) {
      throw new CodigoInvalidoError();
    }
    if (!this.firmaCoincide(version as string, numero as string, vence as string, firma as string)) {
      throw new CodigoInvalidoError();
    }

    const venceEn = new Date(Number(vence));
    if (this.c.reloj.ahora().getTime() >= venceEn.getTime()) throw new CodigoInvalidoError();

    return { origen: "qr_dinamico", identificador: numero as string, venceEn };
  }

  private firmar(version: string, numero: string, vence: string): string {
    return createHmac("sha256", this.c.secreto).update(`${version}.${numero}.${vence}`).digest("base64url");
  }

  private firmaCoincide(version: string, numero: string, vence: string, recibida: string): boolean {
    const esperada = Buffer.from(this.firmar(version, numero, vence));
    const dada = Buffer.from(recibida);
    return esperada.length === dada.length && timingSafeEqual(esperada, dada);
  }
}
