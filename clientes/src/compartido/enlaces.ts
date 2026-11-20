/** Dirección que lleva el QR de la caja: al escanearla, la web del cliente sella su tarjeta. */
export function urlDeSello(baseWeb: string, codigo: string): string {
  return `${baseWeb.replace(/\/+$/, "")}/?c=${encodeURIComponent(codigo)}`;
}

/** Código del QR de la caja a partir de `location.search`. */
export function codigoDeBusqueda(search: string): string | null {
  const codigo = new URLSearchParams(search).get("c");
  return codigo === null || codigo === "" ? null : codigo;
}
