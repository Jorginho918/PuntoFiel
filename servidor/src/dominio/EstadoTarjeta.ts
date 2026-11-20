import type { ReglaSellos } from "./ReglaSellos";

/** Resultado de una operación: los sellos finales y el estado en el que queda la tarjeta. */
export interface TransicionTarjeta {
  readonly sellos: number;
  readonly estado: EstadoTarjeta;
}

/**
 * State: cada estado decide qué se puede hacer con la tarjeta.
 * Los estados no conocen a Tarjeta: reciben datos y devuelven la transición.
 */
export abstract class EstadoTarjeta {
  abstract readonly nombre: string;

  abstract sellar(sellos: number, regla: ReglaSellos): TransicionTarjeta;
  abstract canjear(sellos: number): TransicionTarjeta;
  abstract bloquear(): EstadoTarjeta;
  abstract desbloquear(): EstadoTarjeta;
}
