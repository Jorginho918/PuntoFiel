/** Algo que pasó en el negocio y que otros pueden querer saber (Observer). */
export abstract class EventoDeDominio {
  constructor(readonly ocurridoEn: Date) {}
}

/** Evento que le ocurre a una tarjeta concreta. */
export abstract class EventoDeTarjeta extends EventoDeDominio {
  constructor(
    readonly tarjetaId: string,
    readonly clienteId: string,
    ocurridoEn: Date,
  ) {
    super(ocurridoEn);
  }
}

export class SelloAgregado extends EventoDeTarjeta {
  constructor(
    tarjetaId: string,
    clienteId: string,
    readonly cantidad: number,
    readonly sellosTotales: number,
    ocurridoEn: Date,
  ) {
    super(tarjetaId, clienteId, ocurridoEn);
  }
}

export class PremioDisponible extends EventoDeTarjeta {}

export class PremioCanjeado extends EventoDeTarjeta {
  constructor(
    tarjetaId: string,
    clienteId: string,
    readonly recompensa: string,
    readonly sellosRestantes: number,
    ocurridoEn: Date,
  ) {
    super(tarjetaId, clienteId, ocurridoEn);
  }
}

export class TarjetaBloqueada extends EventoDeTarjeta {}
