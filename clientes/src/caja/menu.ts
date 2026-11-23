import { el } from "../compartido/dom";

export interface ItemDeMenu {
  readonly id: string;
  readonly titulo: string;
}

export interface Menu {
  readonly elemento: HTMLElement;
  /** Marca cuál es la pantalla actual: el botón del menú muestra su nombre. */
  readonly marcar: (id: string) => void;
  /** Deja de escuchar los clics y las teclas de toda la página. Se llama al salir de la pantalla. */
  readonly destruir: () => void;
}

/**
 * Un botón con un menú desplegable. Se cierra al elegir una opción, al tocar fuera o con Escape.
 * `alElegir` recibe el `id` de la opción. La última opción puede ser una acción (como cerrar la caja).
 */
export function crearMenu(items: readonly ItemDeMenu[], alElegir: (id: string) => void): Menu {
  const boton = el("button", { type: "button", class: "menu-boton", "aria-haspopup": "true", "aria-expanded": "false" });
  const lista = el("ul", { class: "menu-lista", role: "menu" });
  lista.hidden = true;

  const opciones = new Map<string, HTMLButtonElement>();
  for (const item of items) {
    const opcion = el("button", { type: "button", role: "menuitem" }, item.titulo);
    opcion.addEventListener("click", () => {
      cerrar();
      alElegir(item.id);
    });
    opciones.set(item.id, opcion);
    lista.append(el("li", {}, opcion));
  }

  const elemento = el("nav", { class: "menu", "aria-label": "Menú de la caja" }, boton, lista);

  function abrir(): void {
    lista.hidden = false;
    boton.setAttribute("aria-expanded", "true");
  }
  function cerrar(): void {
    lista.hidden = true;
    boton.setAttribute("aria-expanded", "false");
  }
  boton.addEventListener("click", () => (lista.hidden ? abrir() : cerrar()));

  const alTocarFuera = (evento: Event) => {
    if (!elemento.contains(evento.target as Node)) cerrar();
  };
  const alPresionarTecla = (evento: KeyboardEvent) => {
    if (evento.key === "Escape") cerrar();
  };
  document.addEventListener("click", alTocarFuera);
  document.addEventListener("keydown", alPresionarTecla);

  return {
    elemento,
    marcar: (id) => {
      boton.textContent = `${items.find((i) => i.id === id)?.titulo ?? "Menú"} ▾`;
      for (const [clave, opcion] of opciones) opcion.setAttribute("aria-current", String(clave === id));
    },
    destruir: () => {
      document.removeEventListener("click", alTocarFuera);
      document.removeEventListener("keydown", alPresionarTecla);
    },
  };
}
