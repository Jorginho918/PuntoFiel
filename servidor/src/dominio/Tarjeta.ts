import { EstadoActiva } from "./EstadoActiva";
import type { EstadoTarjeta, TransicionTarjeta } from "./EstadoTarjeta";
import type { ReglaSellos } from "./ReglaSellos";

/**
 * Contexto del patrón State: lleva los sellos y delega en su estado actual
 * qué se puede hacer. No decide nada por tipo de estado.
 */
export class Tarjeta {
  private _sellos: number;
  private _estado: EstadoTarjeta;

  /** Constructor explícito: también sirve para reconstruir una tarjeta guardada. */
  constructor(
    readonly id: string,
    readonly clienteId: string,
    readonly token: string,
    sellos: number,
    estado: EstadoTarjeta,
  ) {
    this._sellos = sellos;
    this._estado = estado;
  }

  /** Tarjeta recién inscrita: 0 sellos y estado Activa. */
  static nueva(id: string, clienteId: string, token: string): Tarjeta {
    return new Tarjeta(id, clienteId, token, 0, new EstadoActiva());
  }

  get sellos(): number {
    return this._sellos;
  }

  get estado(): EstadoTarjeta {
    return this._estado;
  }

  /** La regla se recibe de afuera: la elige el caso de uso, no la tarjeta. */
  sellar(regla: ReglaSellos): void {
    this.aplicar(this._estado.sellar(this._sellos, regla));
  }

  canjear(): void {
    this.aplicar(this._estado.canjear(this._sellos));
  }

  bloquear(): void {
    this._estado = this._estado.bloquear();
  }

  desbloquear(): void {
    this._estado = this._estado.desbloquear();
  }

  private aplicar(transicion: TransicionTarjeta): void {
    this._sellos = transicion.sellos;
    this._estado = transicion.estado;
  }
}
