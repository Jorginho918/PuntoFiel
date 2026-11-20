/** Registro de cada vez que se sumaron sellos (historial y antitrampa). */
export class MovimientoSello {
  constructor(
    readonly id: string,
    readonly tarjetaId: string,
    readonly cantidad: number,
    readonly fecha: Date,
    readonly origen: string,
  ) {}
}
