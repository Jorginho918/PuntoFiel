export abstract class ErrorDeDominio extends Error {
  constructor(mensaje: string) {
    super(mensaje);
    this.name = new.target.name;
  }
}

/** Se lanza al sellar o canjear una tarjeta bloqueada. */
export class TarjetaBloqueadaError extends ErrorDeDominio {
  constructor() {
    super("La tarjeta está bloqueada");
  }
}

/** Se lanza al intentar canjear sin tener un premio disponible. */
export class PremioNoDisponibleError extends ErrorDeDominio {
  constructor() {
    super("La tarjeta no tiene un premio disponible para canjear");
  }
}
