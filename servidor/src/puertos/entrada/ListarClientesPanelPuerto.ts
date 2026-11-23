import type { FilaClientePanel } from "../salida/ConsultaClientesPanel";
import type { CasoDeUso } from "./CasoDeUso";

export interface ListarClientesPanelEntrada {
  /** Lo que escribió el dueño en el buscador. Puede faltar o venir vacío. */
  readonly buscar?: string;
}

export interface ClientesPanelSalida {
  readonly clientes: readonly FilaClientePanel[];
  /** true si hay más clientes de los que se muestran: conviene afinar la búsqueda. */
  readonly hayMas: boolean;
}

export type ListarClientesPanelPuerto = CasoDeUso<ListarClientesPanelEntrada, ClientesPanelSalida>;
