import "../compartido/estilos.css";
import { crearClienteApi, ErrorDeApi, type RespuestaResumen } from "../compartido/api";
import { API_URL, NOMBRE_NEGOCIO } from "../compartido/config";
import { el, mostrar } from "../compartido/dom";
import { formatearDia, formatearFechaHora, formatearHora } from "../compartido/formato";
import { mensajeDeError } from "../compartido/mensajes";
import { almacenPermanente, crearSesionDeClave } from "../compartido/sesionClave";
import { cifrasDelPanel } from "./cifras";

const ACTUALIZAR_CADA_MS = 30_000;

const raiz = document.getElementById("app");
if (raiz === null) throw new Error("Falta el elemento #app en la página");

const api = crearClienteApi(API_URL);
const almacen = almacenPermanente();
const sesion = crearSesionDeClave("claveDueno");
let detenerRefresco: (() => void) | undefined;

document.title = `Panel · ${NOMBRE_NEGOCIO}`;

function encabezado(): HTMLElement {
  return el("header", { class: "encabezado" }, el("span", { class: "marca" }, `☕ ${NOMBRE_NEGOCIO} · Panel del dueño`));
}

function pantallaEntrar(aviso = ""): void {
  detenerRefresco?.();
  detenerRefresco = undefined;

  const clave = el("input", { id: "clave", type: "password", autocomplete: "current-password", required: true });
  const mensaje = el("p", { class: "mensaje error", role: "alert" }, aviso);
  const boton = el("button", { type: "submit" }, "Entrar");

  async function entrar(evento: Event): Promise<void> {
    evento.preventDefault();
    boton.disabled = true;
    mensaje.textContent = "";
    try {
      // La clave se valida pidiendo el resumen de verdad: si es incorrecta, el servidor responde 401.
      await api.resumenPanel(clave.value);
      sesion.guardar(almacen, clave.value);
      arrancar();
    } catch (error) {
      mensaje.textContent = error instanceof ErrorDeApi && error.estado === 401 ? "La clave no es correcta." : mensajeDeError(error);
      boton.disabled = false;
    }
  }

  mostrar(
    raiz as HTMLElement,
    encabezado(),
    el(
      "section",
      { class: "tarjeta" },
      el("h1", {}, "Entrar al panel"),
      el("p", { class: "suave" }, "Esta clave es distinta a la de la caja."),
      el("form", { onSubmit: entrar }, el("label", { for: "clave" }, "Clave del dueño", clave), mensaje, boton),
    ),
  );
}

function pantallaPanel(clave: string): void {
  const titulo = el("h1", {}, "Resumen de hoy");
  const cifras = el("div", { class: "cifras" });
  const lista = el("div", {}, el("p", { class: "suave" }, "Cargando…"));
  const estado = el("p", { class: "suave", role: "status" }, "Cargando…");

  const cerrarSesion = (aviso = "") => {
    sesion.olvidar(almacen);
    pantallaEntrar(aviso);
  };

  mostrar(
    raiz as HTMLElement,
    encabezado(),
    el("section", { class: "tarjeta" }, titulo, estado, cifras),
    el("section", { class: "tarjeta" }, el("h2", {}, "Últimos canjes"), lista),
    el("p", { class: "pie" }, el("button", { type: "button", class: "enlace", onClick: () => cerrarSesion() }, "Cerrar panel")),
  );

  function pintar(r: RespuestaResumen): void {
    titulo.textContent = `Hoy: ${formatearDia(r.fecha)}`;
    cifras.replaceChildren(
      ...cifrasDelPanel(r).map((c) =>
        el(
          "div",
          { class: "cifra" },
          el("p", { class: "cifra-titulo" }, c.titulo),
          el("p", { class: "cifra-valor" }, String(c.valor)),
          el("p", { class: "suave" }, c.detalle),
        ),
      ),
    );
    lista.replaceChildren(
      r.ultimosCanjes.length === 0
        ? el("p", { class: "suave" }, "Todavía no hay canjes.")
        : el(
            "ul",
            { class: "historial" },
            ...r.ultimosCanjes.map((k) =>
              el(
                "li",
                {},
                el("span", {}, `${k.nombreCliente} · ${k.recompensa}`),
                el("span", { class: "suave" }, formatearFechaHora(k.fecha)),
              ),
            ),
          ),
    );
  }

  async function cargar(): Promise<void> {
    try {
      pintar(await api.resumenPanel(clave));
      estado.textContent = `Actualizado a las ${formatearHora(new Date())}`;
    } catch (error) {
      if (error instanceof ErrorDeApi && error.tipo === "NoAutorizadoError") {
        return cerrarSesion("La clave ya no es válida. Vuelve a ingresarla.");
      }
      estado.textContent = `${mensajeDeError(error)} Reintentando…`;
    }
  }

  const refrescar = () => {
    if (document.visibilityState === "visible") void cargar();
  };
  const cada = window.setInterval(refrescar, ACTUALIZAR_CADA_MS);
  document.addEventListener("visibilitychange", refrescar);
  detenerRefresco?.();
  detenerRefresco = () => {
    window.clearInterval(cada);
    document.removeEventListener("visibilitychange", refrescar);
  };
  void cargar();
}

function arrancar(): void {
  const clave = sesion.leer(almacen);
  if (clave === null) pantallaEntrar();
  else pantallaPanel(clave);
}

arrancar();
