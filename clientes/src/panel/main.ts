import "../compartido/estilos.css";
import {
  crearClienteApi,
  ErrorDeApi,
  type RespuestaClientes,
  type RespuestaEstadisticas,
  type RespuestaResumen,
} from "../compartido/api";
import { API_URL, NOMBRE_NEGOCIO } from "../compartido/config";
import { el, mostrar } from "../compartido/dom";
import { formatearDia, formatearFechaHora, formatearHora } from "../compartido/formato";
import { mensajeDeError } from "../compartido/mensajes";
import { almacenPermanente, crearSesionDeClave } from "../compartido/sesionClave";
import { type Cifra, cifrasDelPanel } from "./cifras";
import { avisoDeClientes, filasDeClientes } from "./clientes";
import { barrasDeEstadisticas, totalesDeEstadisticas } from "./estadisticas";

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
    el("p", { class: "pie" }, el("a", { class: "enlace", href: "/caja/" }, "Volver a la caja")),
  );
}

type Pestana = "hoy" | "estadisticas" | "clientes";

const PESTANAS: readonly { readonly id: Pestana; readonly titulo: string }[] = [
  { id: "hoy", titulo: "Hoy" },
  { id: "estadisticas", titulo: "Estadísticas" },
  { id: "clientes", titulo: "Clientes" },
];

const ESPERA_DEL_BUSCADOR_MS = 350;

function pantallaPanel(clave: string): void {
  let activa: Pestana = "hoy";

  const cerrarSesion = (aviso = "") => {
    sesion.olvidar(almacen);
    pantallaEntrar(aviso);
  };

  /** Todas las pestañas piden datos igual: si la clave ya no sirve, se vuelve a la pantalla de entrada. */
  async function pedir<T>(consulta: () => Promise<T>, alFallar: (mensaje: string) => void): Promise<T | undefined> {
    try {
      return await consulta();
    } catch (error) {
      if (error instanceof ErrorDeApi && error.tipo === "NoAutorizadoError") {
        cerrarSesion("La clave ya no es válida. Vuelve a ingresarla.");
      } else {
        alFallar(`${mensajeDeError(error)} Reintentando…`);
      }
      return undefined;
    }
  }

  // --- Hoy ---
  const titulo = el("h1", {}, "Resumen de hoy");
  const cifras = el("div", { class: "cifras" });
  const lista = el("div", {}, el("p", { class: "suave" }, "Cargando…"));
  const estadoHoy = el("p", { class: "suave", role: "status" }, "Cargando…");
  const vistaHoy = el(
    "div",
    {},
    el("section", { class: "tarjeta" }, titulo, estadoHoy, cifras),
    el("section", { class: "tarjeta" }, el("h2", {}, "Últimos canjes"), lista),
  );

  function pintarCifras(destino: HTMLElement, tarjetas: readonly Cifra[]): void {
    destino.replaceChildren(
      ...tarjetas.map((c) =>
        el(
          "div",
          { class: "cifra" },
          el("p", { class: "cifra-titulo" }, c.titulo),
          el("p", { class: "cifra-valor" }, String(c.valor)),
          el("p", { class: "suave" }, c.detalle),
        ),
      ),
    );
  }

  function pintarHoy(r: RespuestaResumen): void {
    titulo.textContent = `Hoy: ${formatearDia(r.fecha)}`;
    pintarCifras(cifras, cifrasDelPanel(r));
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

  async function cargarHoy(): Promise<void> {
    const r = await pedir(() => api.resumenPanel(clave), (m) => (estadoHoy.textContent = m));
    if (r === undefined) return;
    pintarHoy(r);
    estadoHoy.textContent = `Actualizado a las ${formatearHora(new Date())}`;
  }

  // --- Estadísticas ---
  const totales = el("div", { class: "cifras" });
  const barras = el("div", {}, el("p", { class: "suave" }, "Cargando…"));
  const estadoEstadisticas = el("p", { class: "suave", role: "status" }, "Cargando…");
  const vistaEstadisticas = el(
    "div",
    {},
    el("section", { class: "tarjeta" }, el("h1", {}, "Últimos 7 días"), estadoEstadisticas, totales),
    el("section", { class: "tarjeta" }, el("h2", {}, "Sellos por día"), barras),
  );

  function pintarEstadisticas(r: RespuestaEstadisticas): void {
    pintarCifras(totales, totalesDeEstadisticas(r));
    barras.replaceChildren(
      el(
        "ul",
        { class: "barras" },
        ...barrasDeEstadisticas(r).map((b) => {
          const relleno = el("span", { class: "relleno" });
          // El ancho se pone por código (CSSOM): la política de seguridad no permite style="..." escrito en el HTML.
          relleno.style.width = `${b.porcentaje}%`;
          return el(
            "li",
            {},
            el("span", { class: "dia" }, b.etiqueta),
            el("span", { class: "pista", "aria-hidden": "true" }, relleno),
            el("span", { class: "valor" }, `${b.sellos} ${b.sellos === 1 ? "sello" : "sellos"}`),
          );
        }),
      ),
    );
  }

  async function cargarEstadisticas(): Promise<void> {
    const r = await pedir(() => api.estadisticasPanel(clave), (m) => (estadoEstadisticas.textContent = m));
    if (r === undefined) return;
    pintarEstadisticas(r);
    estadoEstadisticas.textContent = `Actualizado a las ${formatearHora(new Date())}`;
  }

  // --- Clientes ---
  const buscador = el("input", {
    id: "buscar-cliente",
    type: "search",
    placeholder: "Nombre o teléfono",
    autocomplete: "off",
    autocapitalize: "off",
    spellcheck: "false",
  });
  const avisoClientes = el("p", { class: "suave", role: "status" }, "Cargando…");
  const listaClientes = el("div", {});
  const vistaClientes = el(
    "div",
    {},
    el(
      "section",
      { class: "tarjeta" },
      el("h1", {}, "Clientes"),
      el("label", { for: "buscar-cliente" }, "Buscar", buscador),
      avisoClientes,
      listaClientes,
    ),
  );

  function pintarClientes(r: RespuestaClientes, buscado: string): void {
    avisoClientes.textContent = avisoDeClientes(r, buscado);
    listaClientes.replaceChildren(
      el(
        "ul",
        { class: "clientes" },
        ...filasDeClientes(r).map((c) =>
          el(
            "li",
            {},
            el("strong", {}, c.nombre),
            el("span", { class: "suave" }, c.telefono),
            el("span", { class: `estado-tarjeta ${c.estadoClave}` }, `${c.sellos} · ${c.estado}`),
            el("span", { class: "suave" }, `Última visita: ${c.ultimaVisita}`),
          ),
        ),
      ),
    );
  }

  async function cargarClientes(): Promise<void> {
    const buscado = buscador.value;
    const r = await pedir(() => api.clientesPanel(clave, buscado.trim()), (m) => (avisoClientes.textContent = m));
    // Si el dueño siguió escribiendo mientras llegaba la respuesta, esta ya es vieja: no se dibuja.
    if (r === undefined || buscador.value !== buscado) return;
    pintarClientes(r, buscado);
  }

  let espera: number | undefined;
  buscador.addEventListener("input", () => {
    window.clearTimeout(espera);
    espera = window.setTimeout(() => void cargarClientes(), ESPERA_DEL_BUSCADOR_MS);
  });

  // --- Pestañas ---
  const vistas: Record<Pestana, { vista: HTMLElement; cargar: () => Promise<void> }> = {
    hoy: { vista: vistaHoy, cargar: cargarHoy },
    estadisticas: { vista: vistaEstadisticas, cargar: cargarEstadisticas },
    clientes: { vista: vistaClientes, cargar: cargarClientes },
  };

  const botones = PESTANAS.map((p) =>
    el("button", { type: "button", role: "tab", class: "pestana", onClick: () => elegir(p.id) }, p.titulo),
  );

  function elegir(id: Pestana): void {
    activa = id;
    PESTANAS.forEach((p, i) => {
      botones[i]?.setAttribute("aria-selected", String(p.id === id));
      vistas[p.id].vista.hidden = p.id !== id;
    });
    void vistas[id].cargar();
  }

  mostrar(
    raiz as HTMLElement,
    encabezado(),
    el("div", { class: "pestanas", role: "tablist" }, ...botones),
    vistaHoy,
    vistaEstadisticas,
    vistaClientes,
    el(
      "p",
      { class: "pie" },
      el("a", { class: "enlace", href: "/caja/" }, "Volver a la caja"),
      el("button", { type: "button", class: "enlace", onClick: () => cerrarSesion() }, "Cerrar panel"),
    ),
  );

  const refrescar = () => {
    if (document.visibilityState === "visible") void vistas[activa].cargar();
  };
  const cada = window.setInterval(refrescar, ACTUALIZAR_CADA_MS);
  document.addEventListener("visibilitychange", refrescar);
  detenerRefresco?.();
  detenerRefresco = () => {
    window.clearInterval(cada);
    window.clearTimeout(espera);
    document.removeEventListener("visibilitychange", refrescar);
  };
  elegir("hoy");
}

function arrancar(): void {
  const clave = sesion.leer(almacen);
  if (clave === null) pantallaEntrar();
  else pantallaPanel(clave);
}

arrancar();
