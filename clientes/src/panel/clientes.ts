import type { RespuestaClientes } from "../compartido/api";
import { etiquetaDelEstado } from "../compartido/estados";
import { formatearFechaHora } from "../compartido/formato";
import { concordar } from "./cifras";

/** Un cliente de la lista, con todos los textos ya listos para dibujar. */
export interface FilaCliente {
  readonly id: string;
  readonly nombre: string;
  readonly telefono: string;
  readonly sellos: string;
  readonly estado: string;
  /** El estado tal cual lo manda el servidor: sirve para dar color en la pantalla. */
  readonly estadoClave: string;
  readonly ultimaVisita: string;
}

export function filasDeClientes(r: RespuestaClientes): readonly FilaCliente[] {
  return r.clientes.map((c) => ({
    id: c.clienteId,
    nombre: c.nombre,
    telefono: c.telefono,
    sellos: `${c.sellos} ${concordar(c.sellos, "sello", "sellos")}`,
    estado: etiquetaDelEstado(c.estado),
    estadoClave: c.estado,
    ultimaVisita: c.ultimaVisita === null ? "Aún no ha sellado" : formatearFechaHora(c.ultimaVisita),
  }));
}

/** El mensaje que va debajo del buscador, o vacío si no hace falta ninguno. */
export function avisoDeClientes(r: RespuestaClientes, buscado: string): string {
  const texto = buscado.trim();
  if (r.clientes.length === 0) return texto === "" ? "Todavía no hay clientes." : `No encontramos a nadie con «${texto}».`;
  return r.hayMas ? "Se muestran los 50 más recientes. Usa el buscador para encontrar a uno." : "";
}
