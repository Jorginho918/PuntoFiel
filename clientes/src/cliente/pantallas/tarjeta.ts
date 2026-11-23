import { ErrorDeApi, type RespuestaTarjeta } from "../../compartido/api";
import { el, mostrar } from "../../compartido/dom";
import { etiquetaDelEstado } from "../../compartido/estados";
import { formatearFechaHora } from "../../compartido/formato";
import { mensajeDeError } from "../../compartido/mensajes";
import { urlDeTarjeta } from "../../compartido/enlaces";
import { dibujarQR } from "../../compartido/qr";
import { guardarTarjeta } from "../../compartido/tarjetaGuardada";
import { olvidarToken } from "../../compartido/token";
import type { Contexto } from "../contexto";
import { encabezado } from "./encabezado";

const ACTUALIZAR_CADA_MS = 15_000;
const AVISO_VISIBLE_MS = 5_000;

/** Un aviso breve que se muestra arriba de la tarjeta y se quita solo (por ejemplo, "¡Sello agregado!"). */
export interface AvisoTarjeta {
  readonly titulo: string;
  readonly detalle: string;
}

/** El aviso que se está mostrando ahora. Se conserva si la tarjeta se vuelve a dibujar antes de que se quite. */
let avisoActual: HTMLElement | null = null;

function crearAviso(aviso: AvisoTarjeta): HTMLElement {
  const caja = el("div", { class: "aviso-sello", role: "status" }, el("strong", {}, aviso.titulo), el("span", {}, aviso.detalle));
  window.setTimeout(() => {
    caja.remove();
    if (avisoActual === caja) avisoActual = null;
  }, AVISO_VISIBLE_MS);
  return caja;
}

/**
 * La tarjeta del cliente: sellos, estado, QR para canjear e historial. Se actualiza sola.
 * Con `inicial` se dibuja al instante (por ejemplo, tras sellar) y el servidor la corrige apenas responde.
 */
export function pantallaTarjeta(c: Contexto, token: string, aviso?: AvisoTarjeta, inicial?: RespuestaTarjeta): void {
  avisoActual = aviso === undefined ? null : crearAviso(aviso);
  if (inicial === undefined) {
    mostrar(c.raiz, encabezado(), el("p", { class: "suave", role: "status", "data-pantalla": "tarjeta" }, "Cargando tu tarjeta…"));
  } else {
    dibujar(c, token, inicial);
  }
  void cargar(c, token);
  programarActualizacion(c, token);
}

async function cargar(c: Contexto, token: string): Promise<void> {
  try {
    const tarjeta = await c.api.consultar(token);
    guardarTarjeta(c.almacen, token, tarjeta);
    dibujar(c, token, tarjeta);
  } catch (error) {
    dibujarError(c, token, error);
  }
}

/** Detiene el refresco de la pantalla anterior para que nunca haya dos a la vez. */
let detenerRefrescoAnterior: (() => void) | undefined;

/** Refresca cada 15 s y al volver a la pestaña; se detiene solo cuando la tarjeta deja de verse. */
function programarActualizacion(c: Contexto, token: string): void {
  detenerRefrescoAnterior?.();

  const tarjetaALaVista = () => c.raiz.querySelector("[data-pantalla='tarjeta']") !== null;
  const refrescar = () => {
    if (!tarjetaALaVista()) return detener();
    if (document.visibilityState === "visible") void cargar(c, token);
  };
  const cada = window.setInterval(refrescar, ACTUALIZAR_CADA_MS);
  const detener = () => {
    window.clearInterval(cada);
    document.removeEventListener("visibilitychange", refrescar);
  };
  document.addEventListener("visibilitychange", refrescar);
  detenerRefrescoAnterior = detener;
}

function dibujar(c: Contexto, token: string, t: RespuestaTarjeta): void {
  const lienzo = el("canvas", { width: "260", height: "260", role: "img", "aria-label": "Tu código QR para canjear" });
  void dibujarQR(lienzo, token);

  const llenos = Math.min(t.sellos, t.sellosParaPremio);
  const circulos = Array.from({ length: t.sellosParaPremio }, (_, i) =>
    // Un ✓ (texto) toma el color del CSS; el emoji ☕ ignora el color y se ve mal sobre el café.
    el("div", { class: i < llenos ? "sello lleno" : "sello" }, "✓"),
  );

  mostrar(
    c.raiz,
    encabezado(),
    el(
      "div",
      { "data-pantalla": "tarjeta", "data-estado": t.estado },
      avisoActual,
      el(
        "section",
        { class: "tarjeta" },
        el("h1", {}, `Hola, ${t.nombreCliente}`),
        el("p", {}, el("span", { class: "estado" }, etiquetaDelEstado(t.estado))),
        el("div", { class: "aviso-premio" }, `¡Completaste tu tarjeta! Muestra tu código al cajero y recibe: ${t.recompensa}.`),
        el("div", { class: "aviso-bloqueada" }, "Tu tarjeta está bloqueada. Habla con el negocio."),
        el("div", { class: "sellos", role: "img", "aria-label": `${llenos} de ${t.sellosParaPremio} sellos` }, ...circulos),
        el("p", { class: "contador" }, `${t.sellos} de ${t.sellosParaPremio} sellos`),
        el("p", { class: "suave" }, `Al completar tu tarjeta recibes: ${t.recompensa}.`),
      ),
      el(
        "section",
        { class: "tarjeta qr" },
        el("h2", {}, "Tu código"),
        lienzo,
        el("p", { class: "suave" }, "Para sumar un sello, escanea el QR de la caja con la cámara. Para canjear tu premio, muestra este código."),
      ),
      el(
        "section",
        { class: "tarjeta" },
        el("h2", {}, "Tus sellos"),
        t.historial.length === 0
          ? el("p", { class: "suave" }, "Todavía no tienes sellos. ¡Escanea el QR de la caja en tu próxima visita!")
          : el(
              "ul",
              { class: "historial" },
              ...[...t.historial].reverse().slice(0, 10).map((m) =>
                el("li", {}, el("span", {}, `+${m.cantidad} ${m.cantidad === 1 ? "sello" : "sellos"}`), el("span", { class: "suave" }, formatearFechaHora(m.fecha))),
              ),
            ),
      ),
      el(
        "section",
        { class: "tarjeta" },
        el("h2", {}, "Tu enlace"),
        el("p", { class: "suave" }, "Con este enlace abres tu tarjeta en otro celular. Es solo tuyo: no lo compartas."),
        botonCopiarEnlace(token),
      ),
      el(
        "section",
        { class: "tarjeta" },
        el("h2", {}, "Úsala como app"),
        el("p", { class: "suave" }, "iPhone: toca Compartir y luego «Agregar a inicio». Android: abre el menú ⋮ y toca «Instalar app»."),
      ),
    ),
  );
}

/** Copia el enlace de la tarjeta. Si el navegador no deja copiar, lo muestra para copiarlo a mano. */
function botonCopiarEnlace(token: string): HTMLElement {
  const enlace = urlDeTarjeta(location.origin, token);
  const mensaje = el("p", { class: "mensaje", role: "status" });
  const boton = el("button", { type: "button", class: "secundario" }, "Copiar mi enlace");
  boton.addEventListener("click", () => {
    void (async () => {
      try {
        await navigator.clipboard.writeText(enlace);
        mensaje.className = "mensaje ok";
        mensaje.textContent = "Enlace copiado.";
      } catch {
        // Sin permiso para copiar: se deja a la vista para seleccionarlo.
        mensaje.className = "mensaje";
        mensaje.replaceChildren(el("input", { type: "text", readonly: true, value: enlace, "aria-label": "Tu enlace" }));
      }
    })();
  });
  return el("div", { class: "acciones" }, boton, mensaje);
}

function dibujarError(c: Contexto, token: string, error: unknown): void {
  const perdida = error instanceof ErrorDeApi && error.tipo === "TarjetaNoEncontradaError";
  if (perdida) olvidarToken(c.almacen);

  mostrar(
    c.raiz,
    encabezado(),
    el(
      "section",
      // Mientras el error se pueda reintentar, el refresco automático sigue vivo y la pantalla se recupera sola.
      { class: "tarjeta resultado error", "data-pantalla": perdida ? undefined : "tarjeta" },
      el("div", { class: "icono", "aria-hidden": "true" }, "⚠"),
      el("p", { role: "alert" }, mensajeDeError(error)),
      el(
        "div",
        { class: "acciones" },
        perdida
          ? el("button", { type: "button", onClick: () => { history.replaceState(null, "", location.pathname + location.search); c.arrancar(); } }, "Crear una tarjeta nueva")
          : el("button", { type: "button", onClick: () => pantallaTarjeta(c, token) }, "Reintentar"),
      ),
    ),
  );
}
