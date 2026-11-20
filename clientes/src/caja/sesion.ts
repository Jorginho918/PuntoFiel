import type { Almacen } from "../compartido/token";

const CLAVE = "puntofiel.claveCaja";

/**
 * La clave de la caja se guarda solo en sessionStorage: se borra al cerrar la
 * pestaña y no queda en el dispositivo. Nunca va en el código ni en variables VITE_.
 */
export function almacenDeSesion(): Almacen | null {
  try {
    return window.sessionStorage;
  } catch {
    return null;
  }
}

export function leerClave(almacen: Almacen | null): string | null {
  try {
    return almacen?.getItem(CLAVE) ?? null;
  } catch {
    return null;
  }
}

export function guardarClave(almacen: Almacen | null, clave: string): void {
  try {
    almacen?.setItem(CLAVE, clave);
  } catch {
    // Se pedirá de nuevo al recargar.
  }
}

export function olvidarClave(almacen: Almacen | null): void {
  try {
    almacen?.removeItem(CLAVE);
  } catch {
    // Nada que borrar.
  }
}
