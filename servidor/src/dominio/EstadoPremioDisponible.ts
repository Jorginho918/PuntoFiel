import { SELLOS_PARA_PREMIO } from "./constantes";
import { EstadoActiva } from "./EstadoActiva";
import { EstadoBloqueada } from "./EstadoBloqueada";
import { EstadoTarjeta, type TransicionTarjeta } from "./EstadoTarjeta";
import type { ReglaSellos } from "./ReglaSellos";

export class EstadoPremioDisponible extends EstadoTarjeta {
  readonly nombre = "premio_disponible";
  readonly nombreAnterior = null;

  override sellar(sellos: number, regla: ReglaSellos): TransicionTarjeta {
    return { sellos: sellos + regla.cantidad(), estado: this };
  }

  override canjear(sellos: number): TransicionTarjeta {
    const restantes = sellos - SELLOS_PARA_PREMIO;
    const estado = restantes >= SELLOS_PARA_PREMIO ? this : new EstadoActiva();
    return { sellos: restantes, estado };
  }

  override bloquear(): EstadoTarjeta {
    return new EstadoBloqueada(this);
  }

  override desbloquear(): EstadoTarjeta {
    return this;
  }
}
