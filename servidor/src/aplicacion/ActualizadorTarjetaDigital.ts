import type { EventoDeTarjeta } from "../dominio/eventos";
import type { ObservadorDeEventos } from "../puertos/salida/ObservadorDeEventos";
import type { RepositorioTarjetas } from "../puertos/salida/RepositorioTarjetas";
import type { RepositorioTarjetasDigitales } from "../puertos/salida/RepositorioTarjetasDigitales";
import type { SelectorDeFabrica } from "./SelectorDeFabrica";

export interface DependenciasActualizadorTarjetaDigital {
  readonly tarjetas: RepositorioTarjetas;
  readonly digitales: RepositorioTarjetasDigitales;
  readonly fabricas: SelectorDeFabrica;
}

/**
 * Observador: cuando algo le pasa a una tarjeta, refleja su estado en la
 * tarjeta digital del cliente (Wallet, PWA...). No sabe de Google: pregunta
 * el tipo guardado y llama a `actualizar()` de la que corresponda.
 */
export class ActualizadorTarjetaDigital implements ObservadorDeEventos<EventoDeTarjeta> {
  constructor(private readonly d: DependenciasActualizadorTarjetaDigital) {}

  async manejar(evento: EventoDeTarjeta): Promise<void> {
    const tipo = await this.d.digitales.buscarTipo(evento.tarjetaId);
    if (tipo === null) return;

    const digital = this.d.fabricas.tarjetaDeTipo(tipo);
    if (digital === null) return;

    const tarjeta = await this.d.tarjetas.buscarPorId(evento.tarjetaId);
    if (tarjeta === null) return;

    await digital.actualizar(tarjeta);
  }
}
