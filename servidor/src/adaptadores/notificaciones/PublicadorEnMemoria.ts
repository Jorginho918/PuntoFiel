import type { EventoDeDominio } from "../../dominio/eventos";
import type { ObservadorDeEventos } from "../../puertos/salida/ObservadorDeEventos";
import type { PublicadorEventos } from "../../puertos/salida/PublicadorEventos";
import type { RegistroErrores } from "../../puertos/salida/RegistroErrores";

type ClaseDeEvento<E extends EventoDeDominio> = new (...args: never[]) => E;

/**
 * Publicador del patrón Observer. Los observadores se suscriben por clase de
 * evento, así que no hay `switch` por tipo. Si un observador falla, el error se
 * registra y los demás siguen: el sello ya está guardado.
 */
export class PublicadorEnMemoria implements PublicadorEventos {
  private readonly observadores = new Map<Function, ObservadorDeEventos[]>();

  constructor(private readonly registro: RegistroErrores) {}

  suscribir<E extends EventoDeDominio>(clase: ClaseDeEvento<E>, observador: ObservadorDeEventos<E>): void {
    const actuales = this.observadores.get(clase) ?? [];
    this.observadores.set(clase, [...actuales, observador]);
  }

  async publicar(evento: EventoDeDominio): Promise<void> {
    const destinatarios = this.observadores.get(evento.constructor) ?? [];
    await Promise.all(destinatarios.map((o) => this.entregar(evento, o)));
  }

  private async entregar(evento: EventoDeDominio, observador: ObservadorDeEventos): Promise<void> {
    try {
      await observador.manejar(evento);
    } catch (error) {
      this.registro.registrar(`${evento.constructor.name} -> ${observador.constructor.name}`, error);
    }
  }
}
