/** Lo mínimo que se usa de localStorage; así se prueba con uno falso. */
export interface Almacen {
  getItem(clave: string): string | null;
  setItem(clave: string, valor: string): void;
  removeItem(clave: string): void;
}

const CLAVE_TOKEN = "puntofiel.token";

/** Lee el token del fragmento de la dirección (`#t=...`), que nunca viaja al servidor. */
export function tokenDeHash(hash: string): string | null {
  if (!hash.startsWith("#")) return null;
  const token = new URLSearchParams(hash.slice(1)).get("t");
  return token === null || token === "" ? null : token;
}

/**
 * El token de la dirección manda y se guarda; si no hay, se usa el guardado.
 * Un almacenamiento bloqueado (modo privado de Safari) no rompe nada.
 */
export function resolverToken(hash: string, almacen: Almacen): string | null {
  const delEnlace = tokenDeHash(hash);
  if (delEnlace !== null) {
    try {
      almacen.setItem(CLAVE_TOKEN, delEnlace);
    } catch {
      // Se usa igual durante esta visita.
    }
    return delEnlace;
  }
  try {
    return almacen.getItem(CLAVE_TOKEN);
  } catch {
    return null;
  }
}

export function olvidarToken(almacen: Almacen): void {
  try {
    almacen.removeItem(CLAVE_TOKEN);
  } catch {
    // Nada que borrar.
  }
}

/** Lo que el cajero escanea o pega puede ser el token solo o el enlace completo de la tarjeta. */
export function normalizarToken(texto: string): string | null {
  const limpio = texto.trim();
  if (limpio === "") return null;
  if (/^https?:\/\//i.test(limpio)) {
    try {
      return tokenDeHash(new URL(limpio).hash);
    } catch {
      return null;
    }
  }
  return limpio;
}
