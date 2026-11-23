import type { RespuestaResumen } from "../compartido/api";

export interface Cifra {
  readonly titulo: string;
  readonly valor: number;
  readonly detalle: string;
}

/** La palabra concuerda con el número: "visita" si es 1, "visitas" en cualquier otro caso (incluido 0). */
export function concordar(n: number, singular: string, plural: string): string {
  return n === 1 ? singular : plural;
}

/**
 * Las tarjetas del panel, listas para dibujar. Es lógica pura: no toca el DOM.
 * El detalle no repite el número grande (`valor`), solo lo explica.
 */
export function cifrasDelPanel(r: RespuestaResumen): readonly Cifra[] {
  return [
    {
      titulo: "Clientes",
      valor: r.clientes.totales,
      detalle: `${r.clientes.nuevosHoy} ${concordar(r.clientes.nuevosHoy, "nuevo", "nuevos")} hoy`,
    },
    {
      titulo: "Sellos de hoy",
      valor: r.hoy.sellos,
      detalle: `${r.hoy.visitas} ${concordar(r.hoy.visitas, "visita", "visitas")}`,
    },
    { titulo: "Canjes de hoy", valor: r.hoy.canjes, detalle: `${r.canjesTotales} en total` },
    {
      titulo: "Premios por entregar",
      valor: r.premiosPendientes,
      detalle: concordar(r.premiosPendientes, "tarjeta completa", "tarjetas completas"),
    },
  ];
}
