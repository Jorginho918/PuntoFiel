import { ErrorDeApi } from "../../compartido/api";
import { el, mostrar } from "../../compartido/dom";
import { esComprobante } from "../../compartido/enlaces";
import {
  MENSAJE_QR_VENCIDO,
  MENSAJE_SELLO_YA_GUARDADO,
  mensajeDeError,
  mensajeSelloGuardado,
} from "../../compartido/mensajes";
import type { Contexto } from "../contexto";
import { encabezado } from "./encabezado";
import { pantallaUnirse } from "./unirse";

/**
 * Se abre cuando alguien SIN tarjeta escanea el QR de la caja. El código de la caja dura 30 segundos y llenar
 * el formulario toma más, así que se aparta de inmediato en el servidor: a cambio llega un comprobante que
 * dura 20 minutos y reemplaza al código en la dirección. Al terminar de crear la tarjeta, el sello se suma solo.
 */
export function pantallaReservar(c: Contexto, codigo: string): void {
  // Recargar la página después de reservar deja el comprobante en la dirección: ya no hay nada que apartar.
  if (esComprobante(codigo)) return pantallaUnirse(c, MENSAJE_SELLO_YA_GUARDADO);

  mostrar(c.raiz, encabezado(), el("p", { class: "suave", role: "status" }, "Guardando tu sello…"));
  void reservar(c, codigo);
}

async function reservar(c: Contexto, codigo: string): Promise<void> {
  try {
    const r = await c.api.reservarCodigo(codigo);
    // El código de la caja ya se gastó: en la dirección queda el comprobante, que es el que sella al terminar.
    history.replaceState(null, "", `${location.pathname}?c=${encodeURIComponent(r.comprobante)}${location.hash}`);
    pantallaUnirse(c, mensajeSelloGuardado(new Date(r.venceEn), new Date()));
  } catch (error) {
    if (error instanceof ErrorDeApi) {
      // El servidor dijo que ese código ya no sirve (venció o lo usó otra persona): no vale la pena conservarlo.
      history.replaceState(null, "", `${location.pathname}${location.hash}`);
      pantallaUnirse(c, MENSAJE_QR_VENCIDO);
    } else {
      // Sin conexión no se sabe si el código sirve: se deja en la dirección por si todavía alcanza.
      pantallaUnirse(c, `${mensajeDeError(error)} Crea tu tarjeta y, si el sello no se suma, escanea otra vez el QR de la caja.`);
    }
  }
}
