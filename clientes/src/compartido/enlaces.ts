/** Dirección que lleva el QR de la caja: al escanearla, la web del cliente sella su tarjeta. */
export function urlDeSello(baseWeb: string, codigo: string): string {
  return `${baseWeb.replace(/\/+$/, "")}/?c=${encodeURIComponent(codigo)}`;
}

/** Código del QR de la caja a partir de `location.search`. */
export function codigoDeBusqueda(search: string): string | null {
  const codigo = new URLSearchParams(search).get("c");
  return codigo === null || codigo === "" ? null : codigo;
}

/** Enlace de la tarjeta de un cliente. El código va en el fragmento (#t=), que nunca viaja al servidor. */
export function urlDeTarjeta(baseWeb: string, token: string): string {
  return `${baseWeb.replace(/\/+$/, "")}/#t=${token}`;
}

/** El comprobante de reserva (r1) es lo que recibe un cliente nuevo en lugar del código de la caja (v1). */
export function esComprobante(codigo: string): boolean {
  return codigo.startsWith("r1.");
}
