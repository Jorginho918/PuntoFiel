import { SELLOS_PARA_PREMIO } from "../dominio/constantes";
import { TarjetaNoEncontradaError } from "../dominio/errores";
import type {
  ConsultarTarjetaEntrada,
  ConsultarTarjetaPuerto,
  ConsultarTarjetaSalida,
} from "../puertos/entrada/ConsultarTarjetaPuerto";
import type { RepositorioMovimientos } from "../puertos/salida/RepositorioMovimientos";
import type { RepositorioTarjetas } from "../puertos/salida/RepositorioTarjetas";

export interface DependenciasConsultarTarjeta {
  readonly tarjetas: RepositorioTarjetas;
  readonly movimientos: RepositorioMovimientos;
}

export class ConsultarTarjeta implements ConsultarTarjetaPuerto {
  constructor(private readonly d: DependenciasConsultarTarjeta) {}

  async ejecutar(entrada: ConsultarTarjetaEntrada): Promise<ConsultarTarjetaSalida> {
    const tarjeta = await this.d.tarjetas.buscarPorId(entrada.tarjetaId);
    if (tarjeta === null) throw new TarjetaNoEncontradaError(entrada.tarjetaId);

    const movimientos = await this.d.movimientos.listarPorTarjeta(tarjeta.id);

    return {
      tarjetaId: tarjeta.id,
      clienteId: tarjeta.clienteId,
      sellos: tarjeta.sellos,
      estado: tarjeta.estado.nombre,
      sellosParaPremio: SELLOS_PARA_PREMIO,
      historial: movimientos.map((m) => ({ cantidad: m.cantidad, fecha: m.fecha, origen: m.origen })),
    };
  }
}
