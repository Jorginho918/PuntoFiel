import { type ClienteApi, ErrorDeApi, type RespuestaTarjeta } from "../compartido/api";
import { el } from "../compartido/dom";
import { etiquetaDelEstado } from "../compartido/estados";
import { mensajeDeError } from "../compartido/mensajes";
import { normalizarToken } from "../compartido/token";
import { CamaraNoDisponibleError, type Escaner, iniciarEscaner } from "./escaner";

export interface OpcionesCanje {
  readonly api: ClienteApi;
  readonly clave: string;
  readonly alClaveInvalida: () => void;
}

/** Panel de canje: se escanea o pega el código del cliente, se ve su tarjeta y se entrega el premio. */
export function crearPanelDeCanje(o: OpcionesCanje): HTMLElement {
  let escaner: Escaner | undefined;

  const video = el("video", { class: "camara oculto", muted: true, "aria-label": "Cámara para escanear el código del cliente" });
  const botonCamara = el("button", { type: "button", onClick: () => void alternarCamara() }, "Escanear código del cliente");
  const campo = el("input", { id: "codigo-cliente", type: "text", autocomplete: "off", autocapitalize: "off", spellcheck: "false" });
  const mensaje = el("p", { class: "mensaje", role: "status" });
  const resultado = el("div", {});

  function ponerMensaje(texto: string, tipo: "ok" | "error" | ""): void {
    mensaje.textContent = texto;
    mensaje.className = `mensaje ${tipo}`.trim();
  }

  function tratarError(error: unknown): void {
    if (error instanceof ErrorDeApi && error.tipo === "NoAutorizadoError") return o.alClaveInvalida();
    ponerMensaje(mensajeDeError(error), "error");
  }

  async function alternarCamara(): Promise<void> {
    if (escaner !== undefined) return apagarCamara();
    ponerMensaje("", "");
    try {
      video.classList.remove("oculto");
      escaner = await iniciarEscaner(video, (texto) => {
        apagarCamara();
        void buscar(texto);
      });
      botonCamara.textContent = "Cerrar cámara";
    } catch (error) {
      video.classList.add("oculto");
      ponerMensaje(
        error instanceof CamaraNoDisponibleError
          ? "No se pudo usar la cámara. Revisa el permiso o pega el código aquí abajo."
          : mensajeDeError(error),
        "error",
      );
    }
  }

  function apagarCamara(): void {
    escaner?.detener();
    escaner = undefined;
    video.classList.add("oculto");
    botonCamara.textContent = "Escanear código del cliente";
  }

  async function buscar(texto: string): Promise<void> {
    const token = normalizarToken(texto);
    if (token === null) return ponerMensaje("Escribe o pega el código del cliente.", "error");
    ponerMensaje("Buscando la tarjeta…", "");
    resultado.replaceChildren();
    try {
      const tarjeta = await o.api.consultar(token);
      ponerMensaje("", "");
      mostrarTarjeta(token, tarjeta);
    } catch (error) {
      tratarError(error);
    }
  }

  function mostrarTarjeta(token: string, t: RespuestaTarjeta): void {
    const boton = el("button", { type: "button" }, `Entregar premio: ${t.recompensa}`);
    boton.addEventListener("click", () => void entregar(token, boton));
    resultado.replaceChildren(
      el(
        "div",
        { class: "tarjeta", "data-estado": t.estado },
        el("h3", {}, t.nombreCliente),
        el(
          "dl",
          { class: "datos" },
          el("dt", {}, "Sellos"),
          el("dd", {}, `${t.sellos} de ${t.sellosParaPremio}`),
          el("dt", {}, "Estado"),
          el("dd", {}, etiquetaDelEstado(t.estado)),
          el("dt", {}, "Premio"),
          el("dd", {}, t.recompensa),
        ),
        // El botón siempre está activo: el servidor decide si se puede canjear y explica el motivo.
        el("div", { class: "acciones" }, boton, el("button", { type: "button", class: "secundario", onClick: () => resultado.replaceChildren() }, "Cancelar")),
      ),
    );
  }

  async function entregar(token: string, boton: HTMLButtonElement): Promise<void> {
    boton.disabled = true;
    ponerMensaje("", "");
    try {
      const r = await o.api.canjear(token, o.clave);
      resultado.replaceChildren();
      campo.value = "";
      ponerMensaje(`✓ Entregado: ${r.recompensa}. Al cliente le quedan ${r.sellosRestantes} sellos.`, "ok");
    } catch (error) {
      boton.disabled = false;
      tratarError(error);
    }
  }

  return el(
    "section",
    { class: "tarjeta" },
    el("h2", {}, "Canjear premio"),
    el("p", { class: "suave" }, "Pídele al cliente que muestre su código QR y escanéalo, o pega su código."),
    video,
    el("div", { class: "acciones" }, botonCamara),
    el(
      "form",
      {
        class: "pegar-codigo",
        onSubmit: (evento: Event) => {
          evento.preventDefault();
          void buscar(campo.value);
        },
      },
      el("label", { for: "codigo-cliente" }, "O pega el código o el enlace del cliente", campo),
      el("button", { type: "submit", class: "secundario" }, "Buscar tarjeta"),
    ),
    mensaje,
    resultado,
  );
}
