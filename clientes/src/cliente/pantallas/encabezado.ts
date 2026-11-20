import { NOMBRE_NEGOCIO } from "../../compartido/config";
import { el } from "../../compartido/dom";

export function encabezado(): HTMLElement {
  return el("header", { class: "encabezado" }, el("span", { class: "marca" }, `☕ ${NOMBRE_NEGOCIO}`));
}
