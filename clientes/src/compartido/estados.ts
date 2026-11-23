/** Texto de cada estado de la tarjeta. Es una tabla: un estado nuevo es una fila nueva. */
const ETIQUETA_DEL_ESTADO: Readonly<Record<string, string>> = {
  activa: "Activa",
  premio_disponible: "¡Premio disponible!",
  bloqueada: "Bloqueada",
  sin_tarjeta: "Sin tarjeta",
};

export function etiquetaDelEstado(estado: string): string {
  return ETIQUETA_DEL_ESTADO[estado] ?? estado;
}
