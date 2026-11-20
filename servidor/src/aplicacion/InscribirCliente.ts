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
import type { RepositorioTarjetasDigitales } from "../puertos/salida/RepositorioTarjetasDigitales";
import type { SelectorDeFabrica } from "./SelectorDeFabrica";

export interface DependenciasInscribirCliente {
  readonly clientes: RepositorioClientes;
  readonly tarjetas: RepositorioTarjetas;
  readonly digitales: RepositorioTarjetasDigitales;
  readonly fabricas: SelectorDeFabrica;
  readonly reloj: Reloj;
  readonly generador: GeneradorIdentificadores;
}

/** Crea el cliente y su tarjeta, y le pide la tarjeta digital a la fábrica que atiende su dispositivo. */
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

    // Si la emisión falla, el cliente y su tarjeta ya existen y se puede reintentar.
    const digital = this.d.fabricas.fabricaPara(entrada.dispositivo ?? "").crearTarjetaDigital();
    const emision = await digital.emitir(tarjeta, cliente);
    await this.d.digitales.guardar(tarjeta.id, digital.tipo);

    return { clienteId: cliente.id, tarjetaId: tarjeta.id, token: tarjeta.token, tarjetaDigital: emision };
  }
}
