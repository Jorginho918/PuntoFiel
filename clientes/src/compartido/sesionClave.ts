import type { Almacen } from "./token";

/** `sessionStorage` puede no existir o lanzar un error (modo privado, cookies bloqueadas). */
export function almacenDeSesion(): Almacen | null {
  try {
    return window.sessionStorage;
  } catch {
    return null;
  }
}

export interface SesionDeClave {
  leer(almacen: Almacen | null): string | null;
  guardar(almacen: Almacen | null, clave: string): void;
  olvidar(almacen: Almacen | null): void;
}

/**
 * Guarda una clave (de la caja o del dueño) solo en sessionStorage: se borra al cerrar
 * la pestaña y no queda en el dispositivo. Cada clave usa su propia casilla. Nunca va
 * en el código ni en variables VITE_.
 */
export function crearSesionDeClave(nombre: string): SesionDeClave {
  const casilla = `puntofiel.${nombre}`;
  return {
    leer(almacen) {
      try {
        return almacen?.getItem(casilla) ?? null;
      } catch {
        return null;
      }
    },
    guardar(almacen, clave) {
      try {
        almacen?.setItem(casilla, clave);
      } catch {
        // Se pedirá de nuevo al recargar.
      }
    },
    olvidar(almacen) {
      try {
        almacen?.removeItem(casilla);
      } catch {
        // Nada que borrar.
      }
    },
  };
}
