import { ErrorDeRed } from "../../compartido/api";
import { el, mostrar } from "../../compartido/dom";
import { mensajeDeError, mensajeSelloAgregado } from "../../compartido/mensajes";
import { aplicarSello, leerTarjeta } from "../../compartido/tarjetaGuardada";
import type { Contexto } from "../contexto";
import { encabezado } from "./encabezado";
import { pantallaTarjeta } from "./tarjeta";

/** Se abre al escanear el QR de la caja: aplica el código a la tarjeta guardada y muestra el resultado. */
export function pantallaSellar(c: Contexto, token: string, codigo: string): void {
  mostrar(c.raiz, encabezado(), el("p", { class: "suave", role: "status" }, "Sellando tu tarjeta…"));
  void sellar(c, token, codigo);
}

async function sellar(c: Contexto, token: string, codigo: string): Promise<void> {
  try {
    const r = await c.api.sellar(token, codigo);
    quitarCodigoDeLaDireccion();
    // La tarjeta se abre de una vez, con lo que ya sabemos más el sello nuevo; el servidor la corrige apenas responde.
    const guardada = leerTarjeta(c.almacen, token);
    const inicial = guardada === null ? undefined : aplicarSello(guardada, r, new Date());
    pantallaTarjeta(c, token, { titulo: "¡Sello agregado!", detalle: mensajeSelloAgregado(r.cantidadSumada, r.sellos) }, inicial);
  } catch (error) {
    // Con un error del servidor el código ya no sirve; sin conexión se puede reintentar.
    const sinConexion = error instanceof ErrorDeRed;
    if (!sinConexion) quitarCodigoDeLaDireccion();
    resultadoError(c, "No se pudo sellar", mensajeDeError(error), sinConexion ? () => pantallaSellar(c, token, codigo) : undefined);
  }
}

/** Para que recargar la página no vuelva a enviar un código que ya se usó. */
function quitarCodigoDeLaDireccion(): void {
  history.replaceState(null, "", `${location.pathname}${location.hash}`);
}

function resultadoError(c: Contexto, titulo: string, mensaje: string, reintentar?: () => void): void {
  mostrar(
    c.raiz,
    encabezado(),
    el(
      "section",
      { class: "tarjeta resultado error" },
      el("div", { class: "icono", "aria-hidden": "true" }, "⚠"),
      el("h1", {}, titulo),
      el("p", { role: "alert" }, mensaje),
      el(
        "div",
        { class: "acciones" },
        reintentar === undefined ? null : el("button", { type: "button", onClick: reintentar }, "Reintentar"),
        el("button", { type: "button", class: reintentar === undefined ? "" : "secundario", onClick: () => c.arrancar() }, "Ver mi tarjeta"),
      ),
    ),
  );
}
