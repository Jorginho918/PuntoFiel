import type { RespuestaEstadisticas } from "../compartido/api";
import { formatearDiaCorto } from "../compartido/formato";
import { type Cifra, concordar } from "./cifras";

/** Una barra del gráfico: el día, sus números y qué tan alta se dibuja (0 a 100). */
export interface BarraDia {
  readonly fecha: string;
  readonly etiqueta: string;
  readonly sellos: number;
  readonly visitas: number;
  readonly canjes: number;
  readonly clientesNuevos: number;
  readonly porcentaje: number;
}

/** Un día con sellos nunca se ve vacío: la barra más baja que se dibuja mide esto. */
const PORCENTAJE_MINIMO = 6;

/** Las barras de los sellos por día: cada una se mide contra el mejor día. Lógica pura, no toca el DOM. */
export function barrasDeEstadisticas(r: RespuestaEstadisticas): readonly BarraDia[] {
  const mejor = Math.max(0, ...r.dias.map((d) => d.sellos));
  return r.dias.map((d) => ({
    ...d,
    etiqueta: formatearDiaCorto(d.fecha),
    porcentaje: d.sellos === 0 ? 0 : Math.max(PORCENTAJE_MINIMO, Math.round((d.sellos / mejor) * 100)),
  }));
}

/** Las tarjetas con lo que sumaron los últimos 7 días. */
export function totalesDeEstadisticas(r: RespuestaEstadisticas): readonly Cifra[] {
  const t = r.totales;
  return [
    { titulo: "Sellos", valor: t.sellos, detalle: `${t.visitas} ${concordar(t.visitas, "visita", "visitas")} en 7 días` },
    { titulo: "Canjes", valor: t.canjes, detalle: "en 7 días" },
    { titulo: "Clientes nuevos", valor: t.clientesNuevos, detalle: "en 7 días" },
  ];
}
