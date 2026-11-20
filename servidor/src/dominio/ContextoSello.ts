import type { MomentoLocal } from "./MomentoLocal";

/** Datos que las reglas necesitan para decidir si aplican. */
export interface ContextoSello {
  readonly momento: MomentoLocal;
  readonly esCumpleanos: boolean;
}
