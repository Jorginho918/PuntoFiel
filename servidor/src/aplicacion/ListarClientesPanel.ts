import type {
  ClientesPanelSalida,
  ListarClientesPanelEntrada,
  ListarClientesPanelPuerto,
} from "../puertos/entrada/ListarClientesPanelPuerto";
import type { ConsultaClientesPanel } from "../puertos/salida/ConsultaClientesPanel";

const MAXIMO_A_MOSTRAR = 50;
const LARGO_MAXIMO_BUSQUEDA = 60;
/** Símbolos con significado especial al buscar en una base de datos: se cambian por espacios. */
const SIMBOLOS_ESPECIALES = /[%_\,()*"]/g;

export interface DependenciasListarClientesPanel {
  readonly clientes: ConsultaClientesPanel;
}

/** La lista de clientes del dueño: los más recientes primero, con buscador y un tope de 50. */
export class ListarClientesPanel implements ListarClientesPanelPuerto {
  constructor(private readonly d: DependenciasListarClientesPanel) {}

  async ejecutar(entrada: ListarClientesPanelEntrada): Promise<ClientesPanelSalida> {
    const texto = (entrada.buscar ?? "").replace(SIMBOLOS_ESPECIALES, " ").trim().slice(0, LARGO_MAXIMO_BUSQUEDA).trim();
    // Se pide uno de más: si llega, es que hay más clientes de los que se muestran.
    const filas = await this.d.clientes.buscar(texto, MAXIMO_A_MOSTRAR + 1);
    return { clientes: filas.slice(0, MAXIMO_A_MOSTRAR), hayMas: filas.length > MAXIMO_A_MOSTRAR };
  }
}
