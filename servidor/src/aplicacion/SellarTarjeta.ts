import { ClienteNoEncontradoError, TarjetaNoEncontradaError } from "../dominio/errores";
import { type EventoDeDominio, PremioDisponible, SelloAgregado } from "../dominio/eventos";
import { aMomentoLocal } from "../dominio/MomentoLocal";
import { MovimientoSello } from "../dominio/MovimientoSello";
import type { PoliticaAntitrampa } from "../dominio/PoliticaAntitrampa";
import type { SelectorDeRegla } from "../dominio/SelectorDeRegla";
import type {
  SellarTarjetaEntrada,
  SellarTarjetaPuerto,
  SellarTarjetaSalida,
} from "../puertos/entrada/SellarTarjetaPuerto";
import type { GeneradorIdentificadores } from "../puertos/salida/GeneradorIdentificadores";
import type { LectorCodigo } from "../puertos/salida/LectorCodigo";
import type { PublicadorEventos } from "../puertos/salida/PublicadorEventos";
import type { Reloj } from "../puertos/salida/Reloj";
import type { RegistroErrores } from "../puertos/salida/RegistroErrores";
import type { RepositorioClientes } from "../puertos/salida/RepositorioClientes";
import type { RepositorioMovimientos } from "../puertos/salida/RepositorioMovimientos";
import type { RepositorioTarjetas } from "../puertos/salida/RepositorioTarjetas";

export interface DependenciasSellarTarjeta {
  readonly lector: LectorCodigo;
  readonly tarjetas: RepositorioTarjetas;
  readonly clientes: RepositorioClientes;
  readonly movimientos: RepositorioMovimientos;
  readonly selector: SelectorDeRegla;
  readonly politica: PoliticaAntitrampa;
  readonly reloj: Reloj;
  readonly publicador: PublicadorEventos;
  readonly generador: GeneradorIdentificadores;
  /** Dónde se anota si el publicador de eventos falla (los observadores no hacen esperar al cliente). */
  readonly registro: RegistroErrores;
}

/**
 * Orquesta el sello: no tiene reglas propias. La regla de sellos la elige el
 * selector (Strategy), el estado decide si se puede (State) y los observadores
 * reaccionan al evento (Observer).
 */
export class SellarTarjeta implements SellarTarjetaPuerto {
  constructor(private readonly d: DependenciasSellarTarjeta) {}

  async ejecutar(entrada: SellarTarjetaEntrada): Promise<SellarTarjetaSalida> {
    const lectura = await this.d.lector.verificar(entrada.codigo);

    const tarjeta = await this.d.tarjetas.buscarPorToken(entrada.token);
    if (tarjeta === null) throw new TarjetaNoEncontradaError();

    // El cliente y los movimientos no dependen uno del otro: se piden a la vez (una espera menos).
    const [cliente, historial] = await Promise.all([
      this.d.clientes.buscarPorId(tarjeta.clienteId),
      this.d.movimientos.listarPorTarjeta(tarjeta.id),
    ]);
    if (cliente === null) throw new ClienteNoEncontradoError(tarjeta.clienteId);

    const ahora = this.d.reloj.ahora();
    const momento = aMomentoLocal(ahora);
    const regla = this.d.selector.elegir({ momento, esCumpleanos: cliente.esCumpleanos(momento) });

    const estadoAntes = tarjeta.estado;
    tarjeta.sellar(regla); // lanza si la tarjeta está bloqueada
    this.d.politica.verificar(historial, ahora);

    // Recién ahora el sello es válido: solo entonces se gasta el código de uso único.
    await this.d.lector.consumir(lectura);
    await this.d.tarjetas.guardar(tarjeta);
    await this.d.movimientos.guardar(
      new MovimientoSello(this.d.generador.nuevoId(), tarjeta.id, regla.cantidad(), ahora, lectura.origen),
    );

    this.avisar(new SelloAgregado(tarjeta.id, cliente.id, regla.cantidad(), tarjeta.sellos, ahora));
    // Al sellar, el único cambio de estado posible es Activa -> PremioDisponible.
    const cambioDeEstado = tarjeta.estado !== estadoAntes;
    if (cambioDeEstado) {
      this.avisar(new PremioDisponible(tarjeta.id, cliente.id, ahora));
    }

    return {
      tarjetaId: tarjeta.id,
      cantidadSumada: regla.cantidad(),
      sellos: tarjeta.sellos,
      estado: tarjeta.estado.nombre,
    };
  }

  /**
   * Los observadores (actualizar la tarjeta digital, avisos...) corren aparte: el sello ya está guardado y
   * el cliente no tiene por qué esperar a que terminen. Si el publicador falla, se anota y no afecta al sello.
   */
  private avisar(evento: EventoDeDominio): void {
    this.d.publicador.publicar(evento).catch((error: unknown) => {
      this.d.registro.registrar(`${evento.constructor.name} -> publicador`, error);
    });
  }
}
