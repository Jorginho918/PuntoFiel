import { SELLOS_PARA_PREMIO } from "../dominio/constantes";
import { ClienteNoEncontradoError, TarjetaNoEncontradaError } from "../dominio/errores";
import type { Recompensa } from "../dominio/Recompensa";
import type {
  ConsultarTarjetaEntrada,
  ConsultarTarjetaPuerto,
  ConsultarTarjetaSalida,
} from "../puertos/entrada/ConsultarTarjetaPuerto";
import type { RepositorioClientes } from "../puertos/salida/RepositorioClientes";
import type { RepositorioMovimientos } from "../puertos/salida/RepositorioMovimientos";
import type { RepositorioTarjetas } from "../puertos/salida/RepositorioTarjetas";

export interface DependenciasConsultarTarjeta {
  readonly tarjetas: RepositorioTarjetas;
  readonly movimientos: RepositorioMovimientos;
  readonly clientes: RepositorioClientes;
  /** Premio vigente del negocio; se inyecta en main.ts. */
  readonly recompensa: Recompensa;
}

export class ConsultarTarjeta implements ConsultarTarjetaPuerto {
  constructor(private readonly d: DependenciasConsultarTarjeta) {}

  async ejecutar(entrada: ConsultarTarjetaEntrada): Promise<ConsultarTarjetaSalida> {
    const tarjeta = await this.d.tarjetas.buscarPorToken(entrada.token);
    if (tarjeta === null) throw new TarjetaNoEncontradaError();

    const cliente = await this.d.clientes.buscarPorId(tarjeta.clienteId);
    if (cliente === null) throw new ClienteNoEncontradoError(tarjeta.clienteId);

    const movimientos = await this.d.movimientos.listarPorTarjeta(tarjeta.id);

    return {
      tarjetaId: tarjeta.id,
      clienteId: tarjeta.clienteId,
      nombreCliente: cliente.nombre,
      recompensa: this.d.recompensa.descripcion(),
      sellos: tarjeta.sellos,
      estado: tarjeta.estado.nombre,
      sellosParaPremio: SELLOS_PARA_PREMIO,
      historial: movimientos.map((m) => ({ cantidad: m.cantidad, fecha: m.fecha, origen: m.origen })),
    };
  }
}
