import type { CifrasPeriodo, ConsultaEstadisticas, PeriodoPedido } from "../../puertos/salida/ConsultaEstadisticas";
import type { MemoriaRepositorioCanjes } from "./MemoriaRepositorioCanjes";
import type { MemoriaRepositorioClientes } from "./MemoriaRepositorioClientes";
import type { MemoriaRepositorioMovimientos } from "./MemoriaRepositorioMovimientos";

export interface FuentesDeEstadisticas {
  readonly clientes: MemoriaRepositorioClientes;
  readonly movimientos: MemoriaRepositorioMovimientos;
  readonly canjes: MemoriaRepositorioCanjes;
}

/** Calcula las estadísticas recorriendo los repositorios en memoria (para pruebas y modo local). */
export class MemoriaConsultaEstadisticas implements ConsultaEstadisticas {
  constructor(private readonly f: FuentesDeEstadisticas) {}

  async porPeriodo(periodos: readonly PeriodoPedido[]): Promise<readonly CifrasPeriodo[]> {
    const movimientos = this.f.movimientos.todos();
    const canjes = this.f.canjes.todos();
    const clientes = this.f.clientes.todos();

    return periodos.map(({ desde, hasta }) => {
      const dentro = (fecha: Date) => fecha >= desde && fecha < hasta;
      const delPeriodo = movimientos.filter((m) => dentro(m.fecha));
      return {
        sellos: delPeriodo.reduce((suma, m) => suma + m.cantidad, 0),
        visitas: delPeriodo.length,
        canjes: canjes.filter((k) => dentro(k.fecha)).length,
        clientesNuevos: clientes.filter((c) => dentro(c.fechaAutorizacion)).length,
      };
    });
  }
}
