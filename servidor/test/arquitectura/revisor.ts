import { dirname, relative, resolve, sep } from "node:path";

// Captura el texto entre comillas de: import ... from "x", export ... from "x",
// import "x", import("x") y require("x").
const PATRON_IMPORT =
  /(?:\bfrom\s*|\bimport\s*\(?\s*|\brequire\s*\(\s*)["']([^"']+)["']/g;

/**
 * Devuelve la lista de violaciones de un archivo: imports que salen de las
 * capas permitidas o que traen librerías externas.
 *
 * @param archivo     ruta del archivo revisado
 * @param codigo      contenido del archivo
 * @param raizSrc     ruta de servidor/src
 * @param permitidas  carpetas de primer nivel que ese archivo puede importar
 * @param permitirExternas  true para los adaptadores, que sí usan librerías (Express, Supabase...)
 */
export function revisarImports(
  archivo: string,
  codigo: string,
  raizSrc: string,
  permitidas: string[],
  permitirExternas = false,
): string[] {
  const violaciones: string[] = [];

  for (const coincidencia of codigo.matchAll(PATRON_IMPORT)) {
    const destino = coincidencia[1] as string;

    if (!destino.startsWith(".")) {
      if (!permitirExternas) {
        violaciones.push(`${archivo}: importa la librería externa "${destino}"`);
      }
      continue;
    }

    const rutaAbsoluta = resolve(dirname(archivo), destino);
    const [capa] = relative(resolve(raizSrc), rutaAbsoluta).split(sep);

    if (capa === undefined || !permitidas.includes(capa)) {
      violaciones.push(
        `${archivo}: importa "${destino}", que está en "${capa ?? "?"}" (permitidas: ${permitidas.join(", ")})`,
      );
    }
  }

  return violaciones;
}
