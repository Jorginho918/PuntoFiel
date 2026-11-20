import { TarjetaBloqueadaError } from "./errores";
import { EstadoTarjeta, type TransicionTarjeta } from "./EstadoTarjeta";
import type { ReglaSellos } from "./ReglaSellos";

/** Recuerda el estado previo para volver a él al desbloquear, sin `if`. */
export class EstadoBloqueada extends EstadoTarjeta {
  readonly nombre = "bloqueada";

  constructor(private readonly anterior: EstadoTarjeta) {
    super();
  }

  override sellar(_sellos: number, _regla: ReglaSellos): TransicionTarjeta {
    throw new TarjetaBloqueadaError();
  }

  override canjear(_sellos: number): TransicionTarjeta {
    throw new TarjetaBloqueadaError();
  }

  override bloquear(): EstadoTarjeta {
    return this;
  }

  override desbloquear(): EstadoTarjeta {
    return this.anterior;
  }
}
