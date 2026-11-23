import type { ConsultaClientesPanel, FilaClientePanel } from "../../puertos/salida/ConsultaClientesPanel";
import type { MemoriaRepositorioClientes } from "./MemoriaRepositorioClientes";
import type { MemoriaRepositorioMovimientos } from "./MemoriaRepositorioMovimientos";
import type { MemoriaRepositorioTarjetas } from "./MemoriaRepositorioTarjetas";

export interface FuentesDeClientesPanel {
  readonly clientes: MemoriaRepositorioClientes;
  readonly tarjetas: MemoriaRepositorioTarjetas;
  readonly movimientos: MemoriaRepositorioMovimientos;
}

/** Arma la lista recorriendo los repositorios en memoria (para pruebas y modo local). */
export class MemoriaConsultaClientesPanel implements ConsultaClientesPanel {
  constructor(private readonly f: FuentesDeClientesPanel) {}

  async buscar(texto: string, limite: number): Promise<readonly FilaClientePanel[]> {
    const buscado = texto.toLowerCase();
    const tarjetaDelCliente = new Map(this.f.tarjetas.todas().map((t) => [t.clienteId, t]));
    const ultimaVisitaDeLaTarjeta = new Map<string, Date>();
    for (const m of this.f.movimientos.todos()) {
      const anterior = ultimaVisitaDeLaTarjeta.get(m.tarjetaId);
      if (anterior === undefined || m.fecha > anterior) ultimaVisitaDeLaTarjeta.set(m.tarjetaId, m.fecha);
    }

    return this.f.clientes
      .todos()
      .filter((c) => c.nombre.toLowerCase().includes(buscado) || c.telefono.toLowerCase().includes(buscado))
      .sort((a, b) => b.fechaAutorizacion.getTime() - a.fechaAutorizacion.getTime() || a.id.localeCompare(b.id))
      .slice(0, limite)
      .map((c) => {
        const tarjeta = tarjetaDelCliente.get(c.id);
        return {
          clienteId: c.id,
          nombre: c.nombre,
          telefono: c.telefono,
          sellos: tarjeta?.sellos ?? 0,
          estado: tarjeta?.estado.nombre ?? "sin_tarjeta",
          ultimaVisita: tarjeta === undefined ? null : (ultimaVisitaDeLaTarjeta.get(tarjeta.id) ?? null),
          inscritoEn: c.fechaAutorizacion,
        };
      });
  }
}
