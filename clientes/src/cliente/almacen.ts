import type { Almacen } from "../compartido/token";

/** Almacenamiento de respaldo, solo para esta visita, si el navegador bloquea localStorage. */
class AlmacenTemporal implements Almacen {
  private readonly datos = new Map<string, string>();
  getItem(clave: string): string | null {
    return this.datos.get(clave) ?? null;
  }
  setItem(clave: string, valor: string): void {
    this.datos.set(clave, valor);
  }
  removeItem(clave: string): void {
    this.datos.delete(clave);
  }
}

/** Acceder a `localStorage` puede lanzar un error (modo privado, cookies bloqueadas). */
export function almacenSeguro(): Almacen {
  try {
    return window.localStorage;
  } catch {
    return new AlmacenTemporal();
  }
}
