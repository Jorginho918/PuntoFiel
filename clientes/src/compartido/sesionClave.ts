import type { Almacen } from "./token";

/**
 * `localStorage` guarda la clave en este dispositivo hasta que se pulse "Cerrar caja" o
 * "Cerrar panel": así la app instalada no la pide cada vez. Puede lanzar un error
 * (modo privado, cookies bloqueadas); en ese caso no se recuerda nada.
 */
export function almacenPermanente(): Almacen | null {
  try {
    return window.localStorage;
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
 * Guarda una clave (de la caja o del dueño) en el almacenamiento que se le pase. Cada
 * clave usa su propia casilla. Nunca va en el código ni en variables VITE_.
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
