import type { ClienteApi } from "../compartido/api";
import type { Almacen } from "../compartido/token";

/** Lo que reciben las pantallas del cliente. `arrancar` vuelve a elegir la pantalla según la dirección. */
export interface Contexto {
  readonly api: ClienteApi;
  readonly raiz: HTMLElement;
  readonly almacen: Almacen;
  readonly arrancar: () => void;
}
