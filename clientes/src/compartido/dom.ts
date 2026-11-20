type Hijo = Node | string | null | undefined | false;
type Atributos = Record<string, string | boolean | EventListener | undefined>;

/**
 * Crea un elemento. Los textos entran SIEMPRE como nodos de texto (nunca como
 * HTML), así lo que escriba un usuario (su nombre, por ejemplo) no puede
 * ejecutar código en la página.
 *
 * Los atributos que empiezan con "on" (onClick, onSubmit) son eventos.
 */
export function el<K extends keyof HTMLElementTagNameMap>(
  etiqueta: K,
  atributos: Atributos = {},
  ...hijos: Hijo[]
): HTMLElementTagNameMap[K] {
  const nodo = document.createElement(etiqueta);
  for (const [nombre, valor] of Object.entries(atributos)) {
    if (valor === undefined || valor === false) continue;
    if (typeof valor === "function") nodo.addEventListener(nombre.slice(2).toLowerCase(), valor);
    else nodo.setAttribute(nombre, valor === true ? "" : valor);
  }
  for (const hijo of hijos) {
    if (hijo === null || hijo === undefined || hijo === false) continue;
    nodo.append(typeof hijo === "string" ? document.createTextNode(hijo) : hijo);
  }
  return nodo;
}

export function mostrar(raiz: HTMLElement, ...contenido: Node[]): void {
  raiz.replaceChildren(...contenido);
}
