import { Cliente } from "../dominio/Cliente";
import { AutorizacionRequeridaError } from "../dominio/errores";
import { Tarjeta } from "../dominio/Tarjeta";
import type {
  InscribirClienteEntrada,
  InscribirClientePuerto,
  InscribirClienteSalida,
} from "../puertos/entrada/InscribirClientePuerto";
import type { GeneradorIdentificadores } from "../puertos/salida/GeneradorIdentificadores";
import type { Reloj } from "../puertos/salida/Reloj";
import type { RepositorioClientes } from "../puertos/salida/RepositorioClientes";
import type { RepositorioTarjetas } from "../puertos/salida/RepositorioTarjetas";

export interface DependenciasInscribirCliente {
  readonly clientes: RepositorioClientes;
  readonly tarjetas: RepositorioTarjetas;
  readonly reloj: Reloj;
  readonly generador: GeneradorIdentificadores;
}

/** Crea el cliente y su tarjeta. La tarjeta digital (Wallet/PWA) se agrega con la fábrica. */
export class InscribirCliente implements InscribirClientePuerto {
  constructor(private readonly d: DependenciasInscribirCliente) {}

  async ejecutar(entrada: InscribirClienteEntrada): Promise<InscribirClienteSalida> {
    if (!entrada.autorizaDatos) throw new AutorizacionRequeridaError();

    const cliente = new Cliente(
      this.d.generador.nuevoId(),
      entrada.nombre,
      entrada.telefono,
      this.d.reloj.ahora(),
      entrada.fechaNacimiento,
    );
    const tarjeta = Tarjeta.nueva(this.d.generador.nuevoId(), cliente.id, this.d.generador.nuevoToken());

    await this.d.clientes.guardar(cliente);
    await this.d.tarjetas.guardar(tarjeta);

    return { clienteId: cliente.id, tarjetaId: tarjeta.id, token: tarjeta.token };
  }
}
