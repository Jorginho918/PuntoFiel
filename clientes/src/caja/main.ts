import "../compartido/estilos.css";
import { crearClienteApi, ErrorDeApi } from "../compartido/api";
import { API_URL, NOMBRE_NEGOCIO } from "../compartido/config";
import { el, mostrar } from "../compartido/dom";
import { mensajeDeError } from "../compartido/mensajes";
import { crearVistasDelPanel, type VistaDelPanel } from "../panel/vistas";
import { crearPanelDeCanje } from "./canje";
import { crearMenu } from "./menu";
import { iniciarQrDeCaja } from "./qrDeCaja";
import { almacenPermanente, crearSesionDeClave } from "../compartido/sesionClave";

const raiz = document.getElementById("app");
if (raiz === null) throw new Error("Falta el elemento #app en la página");

const api = crearClienteApi(API_URL);
const almacen = almacenPermanente();
const sesion = crearSesionDeClave("claveCaja");
let detenerQr: (() => void) | undefined;
/** Apaga todo lo de la pantalla de la caja que sigue vivo (QR, refresco, menú). */
let detenerPantalla: (() => void) | undefined;

document.title = `Caja · ${NOMBRE_NEGOCIO}`;

function encabezado(menu?: HTMLElement): HTMLElement {
  return el("header", { class: "encabezado" }, el("img", { class: "logo", src: "/logo.png", alt: "", width: "40", height: "40" }), el("span", { class: "marca" }, NOMBRE_NEGOCIO), menu ?? null);
}

function pantallaEntrar(aviso = ""): void {
  detenerPantalla?.();
  detenerPantalla = undefined;

  const clave = el("input", { id: "clave", type: "password", autocomplete: "current-password", required: true });
  const mensaje = el("p", { class: "mensaje error", role: "alert" }, aviso);
  const boton = el("button", { type: "submit" }, "Entrar");

  async function entrar(evento: Event): Promise<void> {
    evento.preventDefault();
    boton.disabled = true;
    mensaje.textContent = "";
    try {
      // La clave se valida pidiendo un código de verdad: si es incorrecta, el servidor responde 401.
      await api.generarCodigo(clave.value);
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
      el("h1", {}, "Entrar a la caja"),
      el("form", { onSubmit: entrar }, el("label", { for: "clave" }, "Clave de la caja", clave), mensaje, boton),
    ),
  );
}

type Vista = "caja" | VistaDelPanel;

/** Las pantallas del menú, y al final la acción de cerrar la caja. */
const OPCIONES_DEL_MENU = [
  { id: "caja", titulo: "Caja" },
  { id: "hoy", titulo: "Hoy" },
  { id: "estadisticas", titulo: "Estadísticas" },
  { id: "clientes", titulo: "Clientes" },
  { id: "salir", titulo: "Cerrar caja" },
] as const;

const ACTUALIZAR_CADA_MS = 30_000;

function pantallaCaja(clave: string): void {
  detenerPantalla?.();

  const lienzo = el("canvas", { width: "360", height: "360", role: "img", "aria-label": "Código QR para sumar sellos" });
  const cuenta = el("p", { class: "cuenta", "aria-live": "off" }, "—");
  const barra = el("span", {});
  const aviso = el("p", { class: "mensaje error", role: "status" });

  const salir = () => {
    sesion.olvidar(almacen);
    pantallaEntrar();
  };
  const claveInvalida = () => {
    sesion.olvidar(almacen);
    pantallaEntrar("La clave ya no es válida. Vuelve a ingresarla.");
  };

  const vistaCaja = el(
    "div",
    { class: "caja" },
    el(
      "section",
      { class: "tarjeta qr qr-grande" },
      el("h2", {}, "Escanea para sumar tu sello"),
      lienzo,
      cuenta,
      el("div", { class: "barra", "aria-hidden": "true" }, barra),
      aviso,
      el("p", { class: "suave" }, "El código cambia solo cada pocos segundos. Cada cliente debe escanear el que ve en ese momento."),
    ),
    crearPanelDeCanje({ api, clave, alClaveInvalida: claveInvalida }),
  );

  const paneles = crearVistasDelPanel({ api, clave, alClaveInvalida: claveInvalida });
  const vistas: Readonly<Record<Vista, HTMLElement>> = {
    caja: vistaCaja,
    hoy: paneles.vistas.hoy.vista,
    estadisticas: paneles.vistas.estadisticas.vista,
    clientes: paneles.vistas.clientes.vista,
  };
  const esVista = (id: string): id is Vista => id in vistas;

  const menu = crearMenu(OPCIONES_DEL_MENU, (id) => (esVista(id) ? elegir(id) : salir()));
  let activa: Vista = "caja";

  /** El QR solo se renueva mientras se ve: en las estadísticas no hace falta pedir códigos. */
  function arrancarQr(): void {
    if (detenerQr !== undefined) return;
    detenerQr = iniciarQrDeCaja({ api, clave, lienzo, cuenta, barra, aviso, alClaveInvalida: claveInvalida });
  }
  function pararQr(): void {
    detenerQr?.();
    detenerQr = undefined;
  }

  function elegir(id: Vista): void {
    activa = id;
    for (const [nombre, vista] of Object.entries(vistas)) vista.hidden = nombre !== id;
    menu.marcar(id);
    if (id === "caja") {
      arrancarQr();
    } else {
      pararQr();
      void paneles.vistas[id].cargar();
    }
  }

  mostrar(raiz as HTMLElement, encabezado(menu.elemento), vistaCaja, vistas.hoy, vistas.estadisticas, vistas.clientes);

  const refrescar = () => {
    if (document.visibilityState === "visible" && activa !== "caja") void paneles.vistas[activa].cargar();
  };
  const cada = window.setInterval(refrescar, ACTUALIZAR_CADA_MS);
  document.addEventListener("visibilitychange", refrescar);
  detenerPantalla = () => {
    pararQr();
    window.clearInterval(cada);
    document.removeEventListener("visibilitychange", refrescar);
    paneles.detener();
    menu.destruir();
  };

  elegir("caja");
}

function arrancar(): void {
  const clave = sesion.leer(almacen);
  if (clave === null) pantallaEntrar();
  else pantallaCaja(clave);
}

/** Mantiene la pantalla de la tablet encendida mientras muestra el QR (si el navegador lo permite). */
async function mantenerPantallaEncendida(): Promise<void> {
  try {
    await navigator.wakeLock?.request("screen");
  } catch {
    // Sin esta función la tablet puede apagar la pantalla; se arregla en sus ajustes.
  }
}
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "visible") void mantenerPantallaEncendida();
});
void mantenerPantallaEncendida();

arrancar();
