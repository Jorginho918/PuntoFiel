import type { EventoDeDominio } from "../../dominio/eventos";

/** Observer: reacciona a un tipo de evento sin que quien lo publica lo conozca. */
export interface ObservadorDeEventos<E extends EventoDeDominio = EventoDeDominio> {
  manejar(evento: E): Promise<void>;
}
