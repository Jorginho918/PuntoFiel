import type { RespuestaSello, RespuestaTarjeta } from "./api";
import type { Almacen } from "./token";

const CASILLA = "puntofiel.tarjeta";

interface Guardada {
  readonly token: string;
  readonly tarjeta: RespuestaTarjeta;
}

/**
 * Guarda la última tarjeta vista para poder mostrarla al instante, sin esperar al servidor.
 * Es solo una copia para dibujar la pantalla: el servidor sigue siendo quien manda y la
 * pantalla se actualiza apenas llega su respuesta. Un almacenamiento bloqueado no rompe nada.
 */
export function guardarTarjeta(almacen: Almacen, token: string, tarjeta: RespuestaTarjeta): void {
  try {
    almacen.setItem(CASILLA, JSON.stringify({ token, tarjeta } satisfies Guardada));
  } catch {
    // Sin copia: la próxima vez se espera al servidor.
  }
}

/** Devuelve la tarjeta guardada solo si es de ese token y tiene la forma esperada. */
export function leerTarjeta(almacen: Almacen, token: string): RespuestaTarjeta | null {
  try {
    const crudo = almacen.getItem(CASILLA);
    if (crudo === null) return null;
    const guardada = JSON.parse(crudo) as Partial<Guardada> | null;
    if (guardada?.token !== token || !tieneForma(guardada.tarjeta)) return null;
    return guardada.tarjeta;
  } catch {
    return null;
  }
}

function tieneForma(t: unknown): t is RespuestaTarjeta {
  if (typeof t !== "object" || t === null) return false;
  const c = t as Record<string, unknown>;
  return (
    typeof c.nombreCliente === "string" &&
    typeof c.recompensa === "string" &&
    typeof c.estado === "string" &&
    typeof c.sellos === "number" &&
    typeof c.sellosParaPremio === "number" &&
    Array.isArray(c.historial)
  );
}

/** La tarjeta como quedó tras el sello, con lo que respondió el servidor. No modifica la original. */
export function aplicarSello(tarjeta: RespuestaTarjeta, sello: RespuestaSello, ahora: Date): RespuestaTarjeta {
  return {
    ...tarjeta,
    sellos: sello.sellos,
    estado: sello.estado,
    historial: [...tarjeta.historial, { cantidad: sello.cantidadSumada, fecha: ahora.toISOString(), origen: "qr" }],
  };
}
