import type { EventoDeDominio } from "../../dominio/eventos";

/** Los casos de uso solo publican; no saben quién reacciona (Observer). */
export interface PublicadorEventos {
  publicar(evento: EventoDeDominio): Promise<void>;
}
