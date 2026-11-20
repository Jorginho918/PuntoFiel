/** Algo que pasó en el negocio y que otros pueden querer saber (Observer). */
export abstract class EventoDeDominio {
  constructor(readonly ocurridoEn: Date) {}
}

export class SelloAgregado extends EventoDeDominio {
  constructor(
    readonly tarjetaId: string,
    readonly clienteId: string,
    readonly cantidad: number,
    readonly sellosTotales: number,
    ocurridoEn: Date,
  ) {
    super(ocurridoEn);
  }
}

export class PremioDisponible extends EventoDeDominio {
  constructor(
    readonly tarjetaId: string,
    readonly clienteId: string,
    ocurridoEn: Date,
  ) {
    super(ocurridoEn);
  }
}

export class PremioCanjeado extends EventoDeDominio {
  constructor(
    readonly tarjetaId: string,
    readonly clienteId: string,
    readonly recompensa: string,
    readonly sellosRestantes: number,
    ocurridoEn: Date,
  ) {
    super(ocurridoEn);
  }
}

export class TarjetaBloqueada extends EventoDeDominio {
  constructor(
    readonly tarjetaId: string,
    readonly clienteId: string,
    ocurridoEn: Date,
  ) {
    super(ocurridoEn);
  }
}
