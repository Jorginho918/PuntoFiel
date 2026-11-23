import {
  type ClienteApi,
  ErrorDeApi,
  type RespuestaClientes,
  type RespuestaEstadisticas,
  type RespuestaResumen,
} from "../compartido/api";
import { el } from "../compartido/dom";
import { formatearDia, formatearFechaHora, formatearHora } from "../compartido/formato";
import { mensajeDeError } from "../compartido/mensajes";
import { type Cifra, cifrasDelPanel } from "./cifras";
import { avisoDeClientes, filasDeClientes } from "./clientes";
import { barrasDeEstadisticas, totalesDeEstadisticas } from "./estadisticas";

export type VistaDelPanel = "hoy" | "estadisticas" | "clientes";

/** Una pantalla del panel: lo que se dibuja y cómo se le piden los datos al servidor. */
export interface VistaCargable {
  readonly vista: HTMLElement;
  readonly cargar: () => Promise<void>;
}

export interface VistasDelPanel {
  readonly vistas: Readonly<Record<VistaDelPanel, VistaCargable>>;
  /** Cancela lo que haya pendiente (por ejemplo, la espera del buscador). */
  readonly detener: () => void;
}

export interface OpcionesVistasDelPanel {
  readonly api: ClienteApi;
  /** La clave de la caja: con ella se ve todo. */
  readonly clave: string;
  /** El servidor dijo que la clave ya no sirve. */
  readonly alClaveInvalida: () => void;
}

const ESPERA_DEL_BUSCADOR_MS = 350;

/** Las tres pantallas del negocio (hoy, estadísticas y clientes), listas para mostrar dentro de la caja. */
export function crearVistasDelPanel(o: OpcionesVistasDelPanel): VistasDelPanel {
  /** Todas piden datos igual: si la clave ya no sirve se avisa a la caja; si no, se muestra el error. */
  async function pedir<T>(consulta: () => Promise<T>, alFallar: (mensaje: string) => void): Promise<T | undefined> {
    try {
      return await consulta();
    } catch (error) {
      if (error instanceof ErrorDeApi && error.tipo === "NoAutorizadoError") o.alClaveInvalida();
      else alFallar(`${mensajeDeError(error)} Reintentando…`);
      return undefined;
    }
  }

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
    const r = await pedir(() => o.api.resumenPanel(o.clave), (m) => (estadoHoy.textContent = m));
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
    const r = await pedir(() => o.api.estadisticasPanel(o.clave), (m) => (estadoEstadisticas.textContent = m));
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
    const r = await pedir(() => o.api.clientesPanel(o.clave, buscado.trim()), (m) => (avisoClientes.textContent = m));
    // Si siguieron escribiendo mientras llegaba la respuesta, esta ya es vieja: no se dibuja.
    if (r === undefined || buscador.value !== buscado) return;
    pintarClientes(r, buscado);
  }

  let espera: number | undefined;
  buscador.addEventListener("input", () => {
    window.clearTimeout(espera);
    espera = window.setTimeout(() => void cargarClientes(), ESPERA_DEL_BUSCADOR_MS);
  });

  return {
    vistas: {
      hoy: { vista: vistaHoy, cargar: cargarHoy },
      estadisticas: { vista: vistaEstadisticas, cargar: cargarEstadisticas },
      clientes: { vista: vistaClientes, cargar: cargarClientes },
    },
    detener: () => window.clearTimeout(espera),
  };
}
