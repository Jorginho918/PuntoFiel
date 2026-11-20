import type { RegistroErrores } from "../../puertos/salida/RegistroErrores";

/** Anota los fallos en la salida de errores; Render los muestra en sus logs. */
export class RegistroConsola implements RegistroErrores {
  registrar(origen: string, error: unknown): void {
    console.error(`[${origen}]`, error);
  }
}
