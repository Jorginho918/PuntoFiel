import { DatosClienteInvalidosError } from "./errores";
import type { MomentoLocal } from "./MomentoLocal";

const FORMATO_FECHA = /^(\d{4})-(\d{2})-(\d{2})$/;

/** Identifica a la persona y su autorización de datos (Ley 1581). */
export class Cliente {
  private readonly cumpleanos: { mes: number; dia: number } | undefined;

  /**
   * @param fechaNacimiento opcional, formato "AAAA-MM-DD"; solo se usa para la promoción de cumpleaños
   */
  constructor(
    readonly id: string,
    readonly nombre: string,
    readonly telefono: string,
    readonly fechaAutorizacion: Date,
    readonly fechaNacimiento?: string,
  ) {
    if (nombre.trim() === "") throw new DatosClienteInvalidosError("el nombre es obligatorio");
    if (telefono.trim() === "") throw new DatosClienteInvalidosError("el teléfono es obligatorio");
    this.cumpleanos = Cliente.leerCumpleanos(fechaNacimiento);
  }

  esCumpleanos(hoy: MomentoLocal): boolean {
    return this.cumpleanos?.mes === hoy.mes && this.cumpleanos?.dia === hoy.dia;
  }

  private static leerCumpleanos(fecha: string | undefined): { mes: number; dia: number } | undefined {
    if (fecha === undefined) return undefined;
    const partes = FORMATO_FECHA.exec(fecha);
    if (partes === null) {
      throw new DatosClienteInvalidosError("la fecha de nacimiento debe ser AAAA-MM-DD");
    }
    return { mes: Number(partes[2]), dia: Number(partes[3]) };
  }
}
