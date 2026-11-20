import type { Request } from "express";
import { SolicitudInvalidaError } from "./errores";

export type Cuerpo = Record<string, unknown>;

/** Solo revisa la FORMA de la petición. Las reglas de negocio las valida el dominio. */
export function cuerpoDe(req: Request): Cuerpo {
  const cuerpo: unknown = req.body;
  if (typeof cuerpo !== "object" || cuerpo === null || Array.isArray(cuerpo)) {
    throw new SolicitudInvalidaError("el cuerpo debe ser un objeto JSON");
  }
  return cuerpo as Cuerpo;
}

export function texto(cuerpo: Cuerpo, campo: string): string {
  const valor = cuerpo[campo];
  if (typeof valor !== "string") throw new SolicitudInvalidaError(`"${campo}" es obligatorio y debe ser texto`);
  return valor;
}

export function textoOpcional(cuerpo: Cuerpo, campo: string): string | undefined {
  return cuerpo[campo] === undefined ? undefined : texto(cuerpo, campo);
}

export function booleano(cuerpo: Cuerpo, campo: string): boolean {
  const valor = cuerpo[campo];
  if (typeof valor !== "boolean") throw new SolicitudInvalidaError(`"${campo}" es obligatorio y debe ser verdadero o falso`);
  return valor;
}

export function parametro(req: Request, nombre: string): string {
  const valor = req.params[nombre];
  if (typeof valor !== "string") throw new SolicitudInvalidaError(`falta "${nombre}" en la ruta`);
  return valor;
}
