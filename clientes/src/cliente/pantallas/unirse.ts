import { el, mostrar } from "../../compartido/dom";
import { NOMBRE_NEGOCIO } from "../../compartido/config";
import { mensajeDeError } from "../../compartido/mensajes";
import type { Contexto } from "../contexto";
import { encabezado } from "./encabezado";
import { pantallaRecuperar } from "./recuperar";

/** Inscripción: nombre, teléfono y autorización de datos (Ley 1581 de 2012). */
export function pantallaUnirse(c: Contexto, aviso?: string): void {
  const nombre = el("input", { id: "nombre", type: "text", autocomplete: "name", required: true, maxlength: "80" });
  const telefono = el("input", { id: "telefono", type: "tel", autocomplete: "tel", inputmode: "tel", required: true, maxlength: "20" });
  const cumple = el("input", { id: "cumple", type: "date", autocomplete: "bday" });
  const acepto = el("input", { id: "acepto", type: "checkbox", required: true });
  const mensaje = el("p", { class: "mensaje error", role: "alert" });
  const boton = el("button", { type: "submit" }, "Crear mi tarjeta");

  async function enviar(evento: Event): Promise<void> {
    evento.preventDefault();
    boton.disabled = true;
    mensaje.textContent = "";
    try {
      const alta = await c.api.inscribir({
        nombre: nombre.value,
        telefono: telefono.value,
        autorizaDatos: acepto.checked,
        fechaNacimiento: cumple.value === "" ? undefined : cumple.value,
      });
      // El token queda en el fragmento de la dirección: de ahí se guarda y se puede instalar como app.
      history.replaceState(null, "", `${location.pathname}${location.search}#t=${encodeURIComponent(alta.token)}`);
      c.arrancar();
    } catch (error) {
      mensaje.textContent = mensajeDeError(error);
      boton.disabled = false;
    }
  }

  mostrar(
    c.raiz,
    encabezado(),
    el(
      "section",
      { class: "tarjeta" },
      el("h1", {}, `Tu tarjeta de ${NOMBRE_NEGOCIO}`),
      aviso === undefined ? null : el("p", { class: "mensaje ok" }, aviso),
      el("p", { class: "suave" }, "Junta 10 sellos y llévate tu premio. Crearla toma menos de un minuto."),
      el(
        "form",
        { onSubmit: enviar },
        el("label", { for: "nombre" }, "Tu nombre", nombre),
        el("label", { for: "telefono" }, "Tu celular", telefono),
        el("label", { for: "cumple" }, "Tu cumpleaños ", el("small", {}, "(opcional: ese día ganas más sellos)"), cumple),
        el(
          "label",
          { class: "casilla", for: "acepto" },
          acepto,
          el(
            "span",
            {},
            "Autorizo el tratamiento de mis datos personales (nombre, celular y fecha de nacimiento) para gestionar mi tarjeta de fidelización, conforme a la Ley 1581 de 2012.",
          ),
        ),
        mensaje,
        boton,
      ),
    ),
    el(
      "p",
      { class: "pie" },
      el("button", { class: "enlace", type: "button", onClick: () => pantallaRecuperar(c) }, "Ya tengo una tarjeta"),
    ),
  );
}
