import type { PremioCanjeado, SelloAgregado } from "../../dominio/eventos";
import { aMomentoLocal } from "../../dominio/MomentoLocal";
import type { ObservadorDeEventos } from "../../puertos/salida/ObservadorDeEventos";

type Sumar = (fecha: Date, cantidad: number) => void;

class PanelAlSellar implements ObservadorDeEventos<SelloAgregado> {
  constructor(private readonly sumar: Sumar) {}

  async manejar(evento: SelloAgregado): Promise<void> {
    this.sumar(evento.ocurridoEn, evento.cantidad);
  }
}

class PanelAlCanjear implements ObservadorDeEventos<PremioCanjeado> {
  constructor(private readonly sumar: Sumar) {}

  async manejar(evento: PremioCanjeado): Promise<void> {
    this.sumar(evento.ocurridoEn, 1);
  }
}

/** Lleva en memoria el resumen del día para el panel del dueño. */
export class ActualizadorPanel {
  private readonly sellos = new Map<string, number>();
  private readonly canjes = new Map<string, number>();

  readonly alSellar: ObservadorDeEventos<SelloAgregado> = new PanelAlSellar((f, n) =>
    this.acumular(this.sellos, f, n),
  );
  readonly alCanjear: ObservadorDeEventos<PremioCanjeado> = new PanelAlCanjear((f, n) =>
    this.acumular(this.canjes, f, n),
  );

  sellosDelDia(fecha: Date): number {
    return this.sellos.get(claveDelDia(fecha)) ?? 0;
  }

  canjesDelDia(fecha: Date): number {
    return this.canjes.get(claveDelDia(fecha)) ?? 0;
  }

  private acumular(destino: Map<string, number>, fecha: Date, cantidad: number): void {
    const clave = claveDelDia(fecha);
    destino.set(clave, (destino.get(clave) ?? 0) + cantidad);
  }
}

/** Día en hora de Colombia, no en UTC. */
function claveDelDia(fecha: Date): string {
  const m = aMomentoLocal(fecha);
  return `${m.anio}-${m.mes}-${m.dia}`;
}
