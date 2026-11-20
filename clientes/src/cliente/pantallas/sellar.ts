import { ErrorDeRed } from "../../compartido/api";
import { el, mostrar } from "../../compartido/dom";
import { mensajeDeError } from "../../compartido/mensajes";
import type { Contexto } from "../contexto";
import { encabezado } from "./encabezado";

/** Se abre al escanear el QR de la caja: aplica el código a la tarjeta guardada y muestra el resultado. */
export function pantallaSellar(c: Contexto, token: string, codigo: string): void {
  mostrar(c.raiz, encabezado(), el("p", { class: "suave", role: "status" }, "Sellando tu tarjeta…"));
  void sellar(c, token, codigo);
}

async function sellar(c: Contexto, token: string, codigo: string): Promise<void> {
  try {
    const r = await c.api.sellar(token, codigo);
    quitarCodigoDeLaDireccion();
    resultado(c, "ok", "✓", "¡Sello agregado!", [
      `+${r.cantidadSumada} ${r.cantidadSumada === 1 ? "sello" : "sellos"} · llevas ${r.sellos}`,
    ]);
  } catch (error) {
    // Con un error del servidor el código ya no sirve; sin conexión se puede reintentar.
    const sinConexion = error instanceof ErrorDeRed;
    if (!sinConexion) quitarCodigoDeLaDireccion();
    resultado(c, "error", "⚠", "No se pudo sellar", [mensajeDeError(error)], sinConexion ? () => pantallaSellar(c, token, codigo) : undefined);
  }
}

/** Para que recargar la página no vuelva a enviar un código que ya se usó. */
function quitarCodigoDeLaDireccion(): void {
  history.replaceState(null, "", `${location.pathname}${location.hash}`);
}

function resultado(
  c: Contexto,
  tipo: "ok" | "error",
  icono: string,
  titulo: string,
  lineas: string[],
  reintentar?: () => void,
): void {
  mostrar(
    c.raiz,
    encabezado(),
    el(
      "section",
      { class: `tarjeta resultado ${tipo}` },
      el("div", { class: "icono", "aria-hidden": "true" }, icono),
      el("h1", {}, titulo),
      ...lineas.map((l) => el("p", { role: tipo === "error" ? "alert" : "status" }, l)),
      el(
        "div",
        { class: "acciones" },
        reintentar === undefined ? null : el("button", { type: "button", onClick: reintentar }, "Reintentar"),
        el("button", { type: "button", class: reintentar === undefined ? "" : "secundario", onClick: () => c.arrancar() }, "Ver mi tarjeta"),
      ),
    ),
  );
}
