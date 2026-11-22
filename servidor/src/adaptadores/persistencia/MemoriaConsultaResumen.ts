import type { ConsultaResumen, DatosResumen } from "../../puertos/salida/ConsultaResumen";
import type { MemoriaRepositorioCanjes } from "./MemoriaRepositorioCanjes";
import type { MemoriaRepositorioClientes } from "./MemoriaRepositorioClientes";
import type { MemoriaRepositorioMovimientos } from "./MemoriaRepositorioMovimientos";
import type { MemoriaRepositorioTarjetas } from "./MemoriaRepositorioTarjetas";

const CANTIDAD_ULTIMOS_CANJES = 10;

export interface FuentesDelResumen {
  readonly clientes: MemoriaRepositorioClientes;
  readonly tarjetas: MemoriaRepositorioTarjetas;
  readonly movimientos: MemoriaRepositorioMovimientos;
  readonly canjes: MemoriaRepositorioCanjes;
}

/** Calcula el resumen recorriendo los repositorios en memoria (para pruebas y modo local). */
export class MemoriaConsultaResumen implements ConsultaResumen {
  constructor(private readonly f: FuentesDelResumen) {}

  async resumen(desde: Date, hasta: Date): Promise<DatosResumen> {
    const enElPeriodo = (fecha: Date) => fecha >= desde && fecha < hasta;

    const clientes = this.f.clientes.todos();
    const movimientos = this.f.movimientos.todos().filter((m) => enElPeriodo(m.fecha));
    const canjes = this.f.canjes.todos();
    const tarjetas = this.f.tarjetas.todas();

    const clienteDeLaTarjeta = new Map(tarjetas.map((t) => [t.id, t.clienteId]));
    const nombreDelCliente = new Map(clientes.map((c) => [c.id, c.nombre]));

    return {
      clientesTotales: clientes.length,
      clientesNuevos: clientes.filter((c) => enElPeriodo(c.fechaAutorizacion)).length,
      sellosSumados: movimientos.reduce((suma, m) => suma + m.cantidad, 0),
      visitas: movimientos.length,
      canjes: canjes.filter((k) => enElPeriodo(k.fecha)).length,
      canjesTotales: canjes.length,
      premiosPendientes: tarjetas.filter((t) => t.estado.nombre === "premio_disponible").length,
      ultimosCanjes: [...canjes]
        .sort((a, b) => b.fecha.getTime() - a.fecha.getTime())
        .slice(0, CANTIDAD_ULTIMOS_CANJES)
        .map((k) => ({
          nombreCliente: nombreDelCliente.get(clienteDeLaTarjeta.get(k.tarjetaId) ?? "") ?? "(cliente eliminado)",
          recompensa: k.recompensa,
          fecha: k.fecha,
        })),
    };
  }
}
