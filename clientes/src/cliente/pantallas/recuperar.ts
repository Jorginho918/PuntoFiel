import { el, mostrar } from "../../compartido/dom";
import { normalizarToken } from "../../compartido/token";
import type { Contexto } from "../contexto";
import { encabezado } from "./encabezado";
import { pantallaUnirse } from "./unirse";

/** Para quien ya tiene tarjeta pero abrió la web en otro navegador o la instaló como app. */
export function pantallaRecuperar(c: Contexto): void {
  const campo = el("input", { id: "enlace", type: "text", autocomplete: "off", autocapitalize: "off", spellcheck: "false" });
  const mensaje = el("p", { class: "mensaje error", role: "alert" });

  function enviar(evento: Event): void {
    evento.preventDefault();
    const token = normalizarToken(campo.value);
    if (token === null) {
      mensaje.textContent = "Pega el enlace de tu tarjeta o tu código.";
      return;
    }
    history.replaceState(null, "", `${location.pathname}${location.search}#t=${encodeURIComponent(token)}`);
    c.arrancar();
  }

  mostrar(
    c.raiz,
    encabezado(),
    el(
      "section",
      { class: "tarjeta" },
      el("h1", {}, "Recupera tu tarjeta"),
      el("p", { class: "suave" }, "Pega el enlace de tu tarjeta (el que recibiste al crearla) o tu código."),
      el(
        "form",
        { onSubmit: enviar },
        el("label", { for: "enlace" }, "Enlace o código", campo),
        mensaje,
        el("button", { type: "submit" }, "Abrir mi tarjeta"),
      ),
    ),
    el("p", { class: "pie" }, el("button", { class: "enlace", type: "button", onClick: () => pantallaUnirse(c) }, "Volver")),
  );
}
