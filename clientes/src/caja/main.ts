import "../compartido/estilos.css";
import { crearClienteApi, ErrorDeApi } from "../compartido/api";
import { API_URL, NOMBRE_NEGOCIO } from "../compartido/config";
import { el, mostrar } from "../compartido/dom";
import { mensajeDeError } from "../compartido/mensajes";
import { crearPanelDeCanje } from "./canje";
import { iniciarQrDeCaja } from "./qrDeCaja";
import { almacenPermanente, crearSesionDeClave } from "../compartido/sesionClave";

const raiz = document.getElementById("app");
if (raiz === null) throw new Error("Falta el elemento #app en la página");

const api = crearClienteApi(API_URL);
const almacen = almacenPermanente();
const sesion = crearSesionDeClave("claveCaja");
let detenerQr: (() => void) | undefined;

document.title = `Caja · ${NOMBRE_NEGOCIO}`;

function encabezado(): HTMLElement {
  return el("header", { class: "encabezado" }, el("span", { class: "marca" }, `☕ ${NOMBRE_NEGOCIO} · Caja`));
}

function pantallaEntrar(aviso = ""): void {
  detenerQr?.();
  detenerQr = undefined;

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

function pantallaCaja(clave: string): void {
  const lienzo = el("canvas", { width: "360", height: "360", role: "img", "aria-label": "Código QR para sumar sellos" });
  const cuenta = el("p", { class: "cuenta", "aria-live": "off" }, "—");
  const barra = el("span", {});
  const aviso = el("p", { class: "mensaje error", role: "status" });

  const salir = () => {
    sesion.olvidar(almacen);
    pantallaEntrar();
  };

  mostrar(
    raiz as HTMLElement,
    encabezado(),
    el(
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
      crearPanelDeCanje({ api, clave, alClaveInvalida: () => { sesion.olvidar(almacen); pantallaEntrar("La clave ya no es válida. Vuelve a ingresarla."); } }),
    ),
    el(
      "p",
      { class: "pie" },
      el("a", { class: "enlace", href: "/caja/panel/" }, "Panel del dueño"),
      el("button", { type: "button", class: "enlace", onClick: salir }, "Cerrar caja"),
    ),
  );

  detenerQr?.();
  detenerQr = iniciarQrDeCaja({
    api,
    clave,
    lienzo,
    cuenta,
    barra,
    aviso,
    alClaveInvalida: () => {
      sesion.olvidar(almacen);
      pantallaEntrar("La clave ya no es válida. Vuelve a ingresarla.");
    },
  });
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
