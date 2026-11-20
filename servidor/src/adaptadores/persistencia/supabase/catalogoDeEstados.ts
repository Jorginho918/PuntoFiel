import { EstadoActiva } from "../../../dominio/EstadoActiva";
import { EstadoBloqueada } from "../../../dominio/EstadoBloqueada";
import { EstadoPremioDisponible } from "../../../dominio/EstadoPremioDisponible";
import type { EstadoTarjeta } from "../../../dominio/EstadoTarjeta";

type Construir = (anterior: string | null) => EstadoTarjeta;

/**
 * Único lugar donde un nombre guardado en la base se convierte en su clase.
 * Es un mapa de construcción en el borde (persistencia), no un `if` por estado
 * dentro del negocio: el dominio sigue sin saber cómo se guarda un estado.
 */
const CONSTRUCTORES: ReadonlyMap<string, Construir> = new Map<string, Construir>([
  ["activa", () => new EstadoActiva()],
  ["premio_disponible", () => new EstadoPremioDisponible()],
  ["bloqueada", (anterior) => new EstadoBloqueada(reconstruirEstado(anterior, null))],
]);

export function reconstruirEstado(nombre: string | null, anterior: string | null): EstadoTarjeta {
  const construir = nombre === null ? undefined : CONSTRUCTORES.get(nombre);
  if (construir === undefined) throw new Error(`Estado desconocido en la base: ${nombre}`);
  return construir(anterior);
}
