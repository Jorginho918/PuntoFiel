import { SELLOS_PARA_PREMIO } from "./constantes";
import { PremioNoDisponibleError } from "./errores";
import { EstadoBloqueada } from "./EstadoBloqueada";
import { EstadoPremioDisponible } from "./EstadoPremioDisponible";
import { EstadoTarjeta, type TransicionTarjeta } from "./EstadoTarjeta";
import type { ReglaSellos } from "./ReglaSellos";

export class EstadoActiva extends EstadoTarjeta {
  readonly nombre = "activa";
  readonly nombreAnterior = null;

  override sellar(sellos: number, regla: ReglaSellos): TransicionTarjeta {
    const total = sellos + regla.cantidad();
    const estado = total >= SELLOS_PARA_PREMIO ? new EstadoPremioDisponible() : this;
    return { sellos: total, estado };
  }

  override canjear(_sellos: number): TransicionTarjeta {
    throw new PremioNoDisponibleError();
  }

  override bloquear(): EstadoTarjeta {
    return new EstadoBloqueada(this);
  }

  override desbloquear(): EstadoTarjeta {
    return this;
  }
}
