import { NOMBRE_NEGOCIO } from "../../compartido/config";
import { el } from "../../compartido/dom";

export function encabezado(): HTMLElement {
  return el("header", { class: "encabezado" }, el("img", { class: "logo", src: "/logo.png", alt: "", width: "40", height: "40" }), el("span", { class: "marca" }, NOMBRE_NEGOCIO));
}
